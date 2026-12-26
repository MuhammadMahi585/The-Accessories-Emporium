'use client'
import { useState, useEffect } from 'react'
import CustomerLayout from '@/app/components/dashboard/customer/layout'
import { useAuth } from '@/app/context/AuthContext'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import { FiTrash2 } from 'react-icons/fi'
import Link from 'next/link'
import { useStore } from '@/app/context/StoreContext'
import { photoOf, productHref, rupees, SHOP, thumb } from '@/app/lib/format'
import { fitFile } from '@/app/lib/fitFile'
import { reportOrder } from '@/app/lib/googleAds'
import { COD_NOTE, DELIVERY_NOTE, DELIVERY_PAGE, METHODS, RETURN_NOTE } from '@/app/lib/delivery'
import QuantityPicker from '../../store/QuantityPicker'

export default function Cart() {
  const router = useRouter()
  const { auth } = useAuth()
  const { refreshCart, notify } = useStore()

  const [cart, setCart] = useState([])
  const [totals, setTotals] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [codeInput, setCodeInput] = useState('')
  const [coupon, setCoupon] = useState('')
  const [updating, setUpdating] = useState(false)
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [shippingAddress, setShippingAddress] = useState({
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  })
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [transactionId, setTransactionId] = useState('')
  const [mobileNumber, setMobileNumber] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [proofName, setProofName] = useState('')
  const [paymentProofUrl, setPaymentProofUrl] = useState('')
  const [isProofUploading, setIsProofUploading] = useState(false)
  const [proofError, setProofError] = useState('')
  const [submissionMessage, setSubmissionMessage] = useState('')

  useEffect(() => {
    if (auth?.isLoading) return
    if (!auth || auth.isAuthenticated === false) {
      router.replace('/components/authentication/login?next=/components/customerComponents/cart')
      return
    }
    if (auth.role === 'admin') {
      router.replace('/components/dashboard/admin')
      return
    }
  }, [auth, router])

  useEffect(() => {
    if (auth.isAuthenticated) {
      fetchCart()
      setAddress()
    }
  }, [auth])

  const setAddress = async () => {
    try {
      const res = await axios.get('/api/getUserAddress')
      if (res.data.success) setShippingAddress(res.data.address)
      if (/^03\d{9}$/.test(res.data.number || '')) setMobileNumber((typed) => typed || res.data.number)
    } catch {
      console.log('error occurred while fetching address')
    }
  }

  const fetchCart = async (code = coupon) => {
    try {
      const res = await axios.get('/api/cart/getCartItems', { params: code ? { code } : {} })
      if (res.data.success) {
        setCart(res.data.cartProducts)
        setTotals(res.data.totals)
        setCoupon(res.data.totals.coupon?.code || '')
      } else {
        setCart([])
        setTotals(null)
        setCoupon('')
      }
      refreshCart()
    } catch (error) {
      if (error.response?.status === 401) router.replace('/components/authentication/login?next=/components/customerComponents/cart')
      else setFormError("Your cart didn't load. Refresh the page to try again.")
    } finally {
      setLoaded(true)
    }
  }

  const changeQuantity = async (productId, quantity) => {
    setUpdating(true)
    try {
      await axios.put('/api/cart/updateQuantity', { productId, quantity })
    } catch (error) {
      notify(error.response?.data?.message || "The quantity didn't change. Please try again.")
    }
    await fetchCart()
    setUpdating(false)
  }

  const applyCoupon = (event) => {
    event.preventDefault()
    fetchCart(codeInput.trim())
  }

  const removeCoupon = () => {
    setCodeInput('')
    fetchCart('')
  }

  const isMobileWallet = ['JazzCash', 'EasyPaisa'].includes(paymentMethod)
  const isBankTransfer = paymentMethod === 'Bank'
  const isCash = paymentMethod === 'COD'
  const localPaymentGuides = {
    JazzCash: {
      title: 'JazzCash Checkout Steps',
      points: [
        'Transfer the exact order amount to JazzCash account 03042454893.',
        'Account holder: Muhammad Mahi.',
        'Use the same mobile number for payment that you enter below.',
        'Save the screenshot and upload it as proof before submitting.'
      ]
    },
    EasyPaisa: {
      title: 'EasyPaisa Checkout Steps',
      points: [
        'Send the order amount to EasyPaisa account 03423566601.',
        'Enter the EasyPaisa transaction/reference ID exactly as shown in the app/SMS.',
        'Upload a clear screenshot receipt so the admin can verify quickly.'
      ]
    },
    Bank: {
      title: 'Bank Transfer Steps',
      points: [
        'Transfer the exact amount to Meezan Bank account 00300112532367.',
        'Account holder: Muhammad Mahi.',
        'Enter the sending bank name and sender account/IBAN used for this transfer.',
        'Upload bank transfer proof or receipt slip before submitting for review.'
      ]
    }
  }

  // Uploads as soon as a receipt is chosen.
  const uploadProof = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setProofError('')
    setFormError('')
    setPaymentProofUrl('')
    setProofName(file.name)
    setIsProofUploading(true)
    try {
      const form = new FormData()
      form.append('file', await fitFile(file))
      setPaymentProofUrl((await axios.post('/api/upload', form)).data.url)
    } catch (error) {
      setProofName('')
      setProofError(error.response?.data?.message || (error.isAxiosError ? '' : error.message) || "The receipt didn't upload. Please try again.")
    } finally {
      setIsProofUploading(false)
    }
  }

  const placeOrder = async () => {
    setSubmissionMessage('')
    const missing =
      (isCash && !/^03\d{9}$/.test(mobileNumber.trim()) && 'Enter the mobile number we can call, like 03001234567.') ||
      (!isCash && !transactionId.trim() && `Enter your ${paymentMethod} transaction ID.`) ||
      (isMobileWallet && !/^03\d{9}$/.test(mobileNumber.trim()) && 'Enter the mobile number you paid from, like 03001234567.') ||
      (isBankTransfer && !bankName.trim() && 'Enter your bank name.') ||
      (isBankTransfer && !accountNumber.trim() && 'Enter the account number you paid from.') ||
      (!isCash && isProofUploading && 'Your receipt is still uploading. Try again in a moment.') ||
      (!isCash && !paymentProofUrl && 'Choose a photo or PDF of your receipt.') ||
      ((!shippingAddress.street?.trim() || !shippingAddress.city?.trim()) && 'Enter your street and city for delivery.')

    setFormError(missing || '')
    if (missing) return

    setIsSubmitting(true)
    try {
      const res = await axios.post('/api/payments/create', {
        paymentMethod,
        transactionId: transactionId.trim(),
        paymentProofUrl,
        mobileNumber: mobileNumber.trim(),
        bankName,
        accountNumber,
        shippingAddress,
        couponCode: coupon,
        expectedTotal: totals.total,
      })

      if (res.data.success) {
        reportOrder(res.data.paymentId, totals.total)
        setTransactionId('')
        setMobileNumber('')
        setBankName('')
        setAccountNumber('')
        setProofName('')
        setPaymentProofUrl('')
        setCodeInput('')
        setSubmissionMessage(isCash ? 'Your order is in. We will call you to confirm it and tell you the delivery charge.' : `Your ${paymentMethod} payment has been submitted. We'll create your order once it's approved.`)
        await fetchCart('')
        window.scrollTo({ top: 0 })
      }
    } catch (error) {
      setFormError(error.response?.data?.message || (isCash ? "Your order wasn't placed. Please try again." : "Your payment wasn't submitted. Please try again."))
      if (error.response?.data?.priceChanged) await fetchCart()
    } finally {
      setIsSubmitting(false)
    }
  }

  const removeFromCart = async (itemId) => {
    try {
      const res = await axios.delete('/api/cart/removeFromCart', { data: { itemId } })
      if (res.data.success) {
        await fetchCart()
      }
    } catch (error) {
      notify(error.response?.data?.message || "That item wasn't removed. Please try again.")
    }
  }

  if (auth?.isLoading || (auth?.isAuthenticated && !loaded)) {
    return <CustomerLayout><div className="section-shell min-h-[60vh] py-10"><h1 className="display mb-8 text-3xl sm:text-4xl">Your cart</h1><p role="status">Loading your cart</p></div></CustomerLayout>
  }

  if (!auth?.isAuthenticated) return null

  const input = 'h-12 w-full rounded-md border border-[#8a8a86] bg-white px-3.5 text-base'
  const label = 'flex flex-col gap-1.5 text-[15px] font-medium'
  const guide = localPaymentGuides[paymentMethod]
  const addressFields = [['street', 'Street'], ['city', 'City'], ['state', 'Province'], ['postalCode', 'Postal code'], ['country', 'Country']]

  return (
    <CustomerLayout>
      <div className="section-shell min-h-[60vh] pb-20 pt-9">
        <h1 className="display mb-8 text-3xl sm:text-4xl">Your cart</h1>

        {submissionMessage && (
          <div role="status" className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[var(--sun)] p-6">
            <p className="text-lg font-semibold">{submissionMessage}</p>
            <Link href="/components/customerComponents/payment" className="brand-button flex h-11 items-center rounded-md px-5 font-semibold">See its status</Link>
          </div>
        )}

        {!cart.length && (
          <div className="rounded-lg bg-[var(--surface-2)] px-6 py-16 text-center">
            <p className="text-xl font-bold">{formError || 'Your cart is empty'}</p>
            <Link href={SHOP} className="brand-button mt-5 inline-flex h-11 items-center rounded-md px-6 font-semibold">Browse products</Link>
          </div>
        )}

        {cart.length > 0 && totals && (
          <div className="grid items-start gap-12 lg:grid-cols-[1.35fr_1fr]">
            <div className="flex min-w-0 flex-col gap-12">
              <ul className="border-t border-[var(--line)]">
                {cart.map((line) => (
                  <li key={line.product._id} className="flex gap-4 border-b border-[var(--line)] py-6 sm:gap-6">
                    <Link href={productHref(line.product)} tabIndex={-1} aria-hidden="true" className="flex h-24 w-24 shrink-0 items-center justify-center rounded-md border border-[var(--line)] p-2 sm:h-32 sm:w-32">
                      <img src={thumb(photoOf(line.product))} alt="" className="max-h-full max-w-full object-contain" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-4">
                      <div className="min-w-0 basis-52">
                        <Link href={productHref(line.product)} className="text-lg font-semibold leading-snug hover:underline">{line.product.name}</Link>
                        <p className="mt-1 text-[var(--ink-soft)]">{rupees(line.salePrice)} each{line.offPercent > 0 && <>, <span className="font-semibold text-[var(--sale)]">{line.offPercent}% off</span></>}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <QuantityPicker value={line.quantity} max={line.product.stock} disabled={updating} onChange={(quantity) => changeQuantity(line.product._id, quantity)} />
                          <button type="button" aria-label={`Remove ${line.product.name}`} onClick={() => removeFromCart(line.product._id)} className="flex h-11 w-11 items-center justify-center text-xl"><FiTrash2 /></button>
                        </div>
                        {line.quantity > line.product.stock && <p className="mt-2 font-semibold text-[var(--sale)]">{line.product.stock > 0 ? `Only ${line.product.stock} left. Lower the quantity to continue.` : 'Out of stock. Remove it to continue.'}</p>}
                      </div>
                      <p className="text-xl font-bold">{rupees(line.lineTotal)}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <section>
                <h2 className="mb-5 text-2xl font-bold">Delivery address</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {addressFields.map(([field, text]) => (
                    <label key={field} className={`${label} ${field === 'street' ? 'sm:col-span-2' : ''}`}>{text}
                      <input type="text" className={input} value={shippingAddress[field] || ''} onChange={(event) => setShippingAddress((prev) => ({ ...prev, [field]: event.target.value }))} />
                    </label>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="mb-5 text-2xl font-bold">Payment</h2>
                <fieldset className="grid gap-3 sm:grid-cols-2">
                  <legend className="sr-only">Payment method</legend>
                  {Object.entries(METHODS).map(([value, text]) => (
                    <label key={value} className={`flex h-14 cursor-pointer items-center gap-3 rounded-md border-2 px-4 font-semibold ${paymentMethod === value ? 'border-[var(--ink)]' : 'border-[var(--line)]'}`}>
                      <input type="radio" name="paymentMethod" value={value} checked={paymentMethod === value} onChange={(event) => setPaymentMethod(event.target.value)} className="h-5 w-5 accent-[var(--ink)]" />{text}
                    </label>
                  ))}
                </fieldset>

                {isCash ? (
                  <>
                    <div className="mt-5 rounded-lg bg-[var(--surface-2)] p-6">
                      <p className="font-bold">Pay {rupees(totals.total)} plus the delivery charge when your order arrives</p>
                      <p className="mt-2">{COD_NOTE}</p>
                    </div>
                    <label className={`${label} mt-6 sm:max-w-sm`}>Mobile number we can call
                      <input type="tel" autoComplete="tel" value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} placeholder="03001234567" className={input} />
                    </label>
                  </>
                ) : (<>
                <div className="mt-5 rounded-lg bg-[var(--surface-2)] p-6">
                  <p className="font-bold">Send {rupees(totals.total)}, then fill in the details below</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">{guide.points.map((point) => <li key={point}>{point}</li>)}</ul>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className={label}>Transaction ID
                    <input type="text" value={transactionId} onChange={(event) => setTransactionId(event.target.value)} className={input} />
                  </label>
                  {isMobileWallet && (
                    <label className={label}>Mobile number you paid from
                      <input type="tel" value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} placeholder="03001234567" className={input} />
                    </label>
                  )}
                  {isBankTransfer && (
                    <>
                      <label className={label}>Your bank
                        <input type="text" value={bankName} onChange={(event) => setBankName(event.target.value)} className={input} />
                      </label>
                      <label className={label}>Your account number or IBAN
                        <input type="text" value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} className={input} />
                      </label>
                    </>
                  )}
                </div>
                <label className="mt-4 flex min-h-20 cursor-pointer flex-col justify-center rounded-lg border-2 border-dashed border-[#8a8a86] px-5 py-4 focus-within:outline-3 focus-within:outline-[var(--ring)] hover:border-[var(--ink)]">
                  <span className="font-semibold">{isProofUploading ? 'Uploading your receipt' : paymentProofUrl ? 'Receipt uploaded' : 'Upload your receipt'}</span>
                  <span className="text-[15px] text-[var(--ink-soft)] [overflow-wrap:anywhere]">{proofName ? `${proofName}${paymentProofUrl ? '. Choose another file to replace it.' : ''}` : 'A photo, screenshot or PDF'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={isProofUploading} onChange={uploadProof} className="sr-only" />
                </label>
                <p role="status" className="sr-only">{isProofUploading ? 'Uploading your receipt' : paymentProofUrl ? 'Receipt uploaded' : ''}</p>
                {proofError && <p role="alert" className="mt-2 font-semibold text-[var(--sale)]">{proofError}</p>}
                </>)}
              </section>
            </div>

            <aside className="rounded-lg border border-[var(--line)] p-6 lg:sticky lg:top-36">
              <h2 className="text-2xl font-bold">Order summary</h2>
              <form onSubmit={applyCoupon} className="mt-5">
                <label htmlFor="coupon" className="text-[15px] font-medium">Coupon code</label>
                <div className="mt-1.5 flex gap-2">
                  <input id="coupon" type="text" value={codeInput} onChange={(event) => setCodeInput(event.target.value.toUpperCase())} disabled={Boolean(totals.coupon)} className={`${input} min-w-0 flex-1`} />
                  {totals.coupon
                    ? <button type="button" onClick={removeCoupon} className="h-12 rounded-md border border-[var(--ink)] px-5 font-semibold">Remove</button>
                    : <button type="submit" disabled={!codeInput.trim()} className="h-12 rounded-md border border-[var(--ink)] px-5 font-semibold disabled:border-[var(--line)] disabled:text-[var(--ink-soft)]">Apply</button>}
                </div>
                {totals.couponError && <p role="alert" className="mt-2 text-[15px] text-[var(--sale)]">{totals.couponError}</p>}
              </form>
              <dl className="mt-6 flex flex-col gap-3 border-t border-[var(--line)] pt-5">
                <div className="flex justify-between gap-4"><dt>Items</dt><dd>{rupees(totals.listTotal)}</dd></div>
                {totals.savings > 0 && <div className="flex justify-between gap-4 text-[var(--sale)]"><dt>Discounts</dt><dd>-{rupees(totals.savings)}</dd></div>}
                {totals.coupon && <div className="flex justify-between gap-4 text-[var(--sale)]"><dt>Code {totals.coupon.code}</dt><dd>-{rupees(totals.coupon.discount)}</dd></div>}
                <div className="flex justify-between gap-4"><dt>Delivery charge</dt><dd>Separate</dd></div>
                <div className="flex items-baseline justify-between gap-4 border-t border-[var(--line)] pt-4 text-2xl font-bold"><dt>Total</dt><dd>{rupees(totals.total)}</dd></div>
              </dl>
              <p className="mt-4 text-[15px]">{DELIVERY_NOTE}</p>
              {formError && <p role="alert" className="mt-4 font-semibold text-[var(--sale)]">{formError}</p>}
              <button type="button" onClick={placeOrder} disabled={isSubmitting || updating} className="brand-button mt-5 h-13 w-full rounded-md py-3.5 text-lg font-semibold disabled:bg-[#8a8a86]">{isSubmitting ? 'Sending' : isCash ? 'Place order' : 'Submit payment'}</button>
              <p className="mt-3 text-[15px] text-[var(--ink-soft)]">{!isCash && 'We check your payment, then create your order. '}{RETURN_NOTE} <Link href={DELIVERY_PAGE} className="underline">Delivery and returns</Link></p>
            </aside>
          </div>
        )}
      </div>
    </CustomerLayout>
  )
}
