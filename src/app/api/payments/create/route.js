import { NextResponse } from "next/server";
import { readAddress } from "@/app/lib/account";
import { ApiError, failure, readJson, storedFile, text } from "@/app/lib/api";
import { getLiveOffers } from "@/app/lib/liveOffers";
import { quoteCart } from "@/app/lib/pricing";
import { addressOf, limit } from "@/app/lib/rateLimit";
import { requireUser } from "@/app/lib/requireAdmin";
import Payment from "@/app/models/payment";
import Product from "@/app/models/products";
import User from "@/app/models/user";

const MAX_WAITING = 3;
const TAKEN = "This transaction ID was already submitted. Check your payments page.";

export async function POST(req) {
  let cash = false;
  try {
    const user = await requireUser();
    const body = await readJson(req);
    const paymentMethod = text(body.paymentMethod, 20);
    if (!["COD", "JazzCash", "EasyPaisa", "Bank"].includes(paymentMethod)) throw new ApiError("Choose cash on delivery, JazzCash, EasyPaisa or bank transfer.");
    cash = paymentMethod === "COD";
    const wallet = ["JazzCash", "EasyPaisa"].includes(paymentMethod);

    let transactionId = cash ? "" : text(body.transactionId, 60);
    if (!cash && !transactionId) throw new ApiError(`Transaction ID is required for ${paymentMethod}.`);
    const paymentProofUrl = cash ? "" : storedFile(body.paymentProofUrl);
    const mobileNumber = text(body.mobileNumber, 20);
    if (wallet && !/^03\d{9}$/.test(mobileNumber)) throw new ApiError(`Enter the ${paymentMethod} mobile number you paid from, like 03001234567.`);
    if (cash && !/^03\d{9}$/.test(mobileNumber)) throw new ApiError("Enter the mobile number we can call, like 03001234567.");
    const bankName = text(body.bankName, 60);
    const accountNumber = text(body.accountNumber, 40);
    if (paymentMethod === "Bank" && !bankName) throw new ApiError("Bank name is required for bank transfers.");
    if (paymentMethod === "Bank" && !accountNumber) throw new ApiError("Account number is required for bank transfers.");
    const shippingAddress = readAddress(body.shippingAddress || {});
    if (!shippingAddress.street || !shippingAddress.city) throw new ApiError("Enter your street and city for delivery.");
    const couponCode = text(body.couponCode, 24);
    const { expectedTotal } = body;

    await limit("payment", user.userId, 20, 60);
    if (cash) {
      const orders = await Payment.find({ user: user.userId, method: "COD" }).select("reviewStatus").lean();
      if (orders.filter((order) => order.reviewStatus === "pending").length >= MAX_WAITING) throw new ApiError(`You already have ${MAX_WAITING} cash on delivery orders waiting for our call. Please wait for it, or call us.`, 409);
      // Numbered per customer. The database keeps every reference once, so a double click cannot place two orders.
      transactionId = `COD-${user.userId.slice(-8).toUpperCase()}-${orders.length + 1}`;
    }
    const earlier = cash ? null : await Payment.findOne({ paymentRef: transactionId }).select("user reviewStatus").lean();
    // A customer may send their own rejected payment again, for example with a clearer receipt.
    if (earlier && !(String(earlier.user) === user.userId && earlier.reviewStatus === "rejected")) throw new ApiError(TAKEN, 409);

    const customer = await User.findById(user.userId).populate("cart.product");

    if (!customer?.cart?.length) {
      return NextResponse.json({ success: false, message: "Cart is empty" }, { status: 400 });
    }

    const cartItems = [];

    for (const item of customer.cart) {
      if (!item.product) continue;
      const product = await Product.findById(item.product._id).lean();

      if (!product || product.stock <= 0) {
        return NextResponse.json(
          {
            success: false,
            message: `${item.product.name} is currently out of stock. Please update your cart and try again.`,
          },
          { status: 400 }
        );
      }

      if (item.quantity > product.stock) {
        return NextResponse.json(
          {
            success: false,
            message: `${item.product.name} quantity is higher than current stock. Please adjust the cart before submitting payment.`,
          },
          { status: 400 }
        );
      }

      cartItems.push({ product, quantity: item.quantity });
    }

    const quote = quoteCart(cartItems, await getLiveOffers(), couponCode);
    const totalAmount = quote.total;

    // An offer can start or end while the customer is checking out. Never charge a total they did not see.
    if (quote.couponError || (expectedTotal !== undefined && Number(expectedTotal) !== totalAmount)) {
      return NextResponse.json(
        {
          success: false,
          priceChanged: true,
          message: `${quote.couponError || "A price in your cart has changed."} Please check the new total before submitting.`,
        },
        { status: 409 }
      );
    }

    const cartSnapshot = quote.lines.map((line) => ({
      product: line.product._id,
      name: line.product.name,
      priceAtPurchase: line.salePrice,
      quantity: line.quantity,
    }));

    // The database keeps every ID once, so the rejected payment's ID gets a note that sets it apart.
    const rename = (id) => earlier && Payment.updateOne({ _id: earlier._id }, { $set: { paymentRef: id, "gatewayDetails.transactionId": id } });
    await rename(`${transactionId} (sent again, ${String(earlier?._id).slice(-6)})`);

    const payment = await Payment.create({
      user: user.userId,
      method: paymentMethod,
      amount: totalAmount,
      status: "pending",
      reviewStatus: "pending",
      paymentProofUrl,
      paymentRef: transactionId,
      shippingAddress,
      cartSnapshot,
      couponCode: quote.coupon?.code || "",
      couponDiscount: quote.coupon?.discount || 0,
      gatewayDetails: {
        ...(cash ? {} : { transactionId }),
        mobileNumber: paymentMethod === "Bank" ? undefined : mobileNumber,
        bankName: paymentMethod === "Bank" ? bankName : "",
        accountNumber: paymentMethod === "Bank" ? accountNumber : "",
      },
      deviceInfo: (req.headers.get("user-agent") || "").slice(0, 300),
      ipAddress: addressOf(req),
    }).catch(async (error) => {
      await rename(transactionId)?.catch(() => {});
      throw error;
    });

    await User.findByIdAndUpdate(user.userId, { $set: { cart: [] } });

    return NextResponse.json({
      success: true,
      message: cash ? "Order received. We will call you to confirm it." : `${paymentMethod} payment submitted for review.`,
      paymentId: payment._id,
    });
  } catch (error) {
    return failure(error.code === 11000 ? new ApiError(cash ? "This order was already sent. Check your orders page." : TAKEN, 409) : error);
  }
}
