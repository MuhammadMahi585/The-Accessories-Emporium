# AE Online

An online shop for computer accessories in Rawalpindi, Pakistan. Customers can look at products in 3D, pay cash on delivery and track their orders. The shop owner runs everything from an admin panel.

**Live site:** [the-accessories-emporium.vercel.app](https://the-accessories-emporium.vercel.app)

![Home page](./assets/readme/home.jpg)

## Contents

- [For customers](#for-customers)
- [For the shop owner](#for-the-shop-owner)
- [On a phone](#on-a-phone)
- [Built with](#built-with)
- [Run it on your computer](#run-it-on-your-computer)
- [Settings](#settings)
- [Tests](#tests)
- [Folders](#folders)
- [Put it online](#put-it-online)

## For customers

### Find a product

A menu with every category and brand, filters for brand, price and stock, and a 3D shelf view. The search finishes words, understands spelling mistakes and prices ("mouse under 3000"), and suggests what to look for.

![Categories menu](./assets/readme/menu.jpg)

![All products](./assets/readme/shop.jpg)

### Look at it closely

Each product can be turned in 3D, shaped from its own photo. Products photographed in their packet are shown as a 3D box. There is also a zoom view and, where one has been made, a turning video. Below that are its features, reviews from customers and similar products.

![Product page](./assets/readme/product.jpg)

### Order it

Customers can pay cash on delivery, or by JazzCash, EasyPaisa or bank transfer with a receipt. Coupon codes work in the cart.

![Cart](./assets/readme/cart.jpg)

![Checkout with cash on delivery](./assets/readme/checkout.jpg)

### Delivery and returns

- Delivery charges are separate from the product price. The shop calls to confirm the order and the charge.
- Customers check the product when they collect it. If there is any problem with it, they give it back to the delivery rider.

![Delivery and returns](./assets/readme/delivery-and-returns.jpg)

### Follow the order

Every step from placed to delivered, a receipt to download, and a reminder to review what they bought. Only customers who bought a product can review it.

![Orders](./assets/readme/orders.jpg)

![Sign in](./assets/readme/sign-in.jpg)

## For the shop owner

### Overview

Sales, orders and best sellers for any period, with a download for Excel. A Visitors page shows how many people came and from where.

![Admin overview](./assets/readme/admin-overview.jpg)

### Orders

Check new orders, enter the delivery charge, confirm or refuse, and update the delivery status.

![Admin orders](./assets/readme/admin-orders.jpg)

### Products

Add and edit products, set discounts, upload photos and make a 3D video from a photo.

![Admin products](./assets/readme/admin-products.jpg)

![Add a product](./assets/readme/admin-add-product.jpg)

### Excel

**Download Excel** saves every product with its category, price and quantity.

**Add from Excel** reads a sheet with the headings Product name, Price and Quantity. Category, Description and Photo link are optional.

- New products get a photo from a web search. A photo is picked by itself only when its title or address has the same model. Otherwise the admin chooses one or uploads their own.
- Products already in the shop get the new price and quantity, so a downloaded list can be changed in Excel and uploaded again.
- Nothing is saved until the admin has checked it. Rows with a mistake are listed with the reason.

One file can have up to 500 products. Finding photos needs the `SERPER_API_KEY` setting.

![Adding products from Excel](./assets/readme/admin-excel.jpg)

### Ready to add

27 keyboards, mice, headsets and more from A4Tech, Bloody, Logitech and Redragon, with photos, descriptions and features already filled in. Most have a suggested price. Type the stock, and they go in the shop.

![Products ready to add](./assets/readme/admin-ready-to-add.jpg)

The panel also has pages for offers with coupon codes and for managing admins.

## On a phone

<p>
  <img src="./assets/readme/phone-home.jpg" alt="Home page on a phone" width="260">
  <img src="./assets/readme/phone-product.jpg" alt="Product page on a phone" width="260">
  <img src="./assets/readme/phone-cart.jpg" alt="Cart on a phone" width="260">
</p>

## Built with

| Part | Tool |
| --- | --- |
| Website and API | Next.js 16 (App Router), React 19 |
| Design | Tailwind CSS 4 |
| 3D | Three.js |
| Database | MongoDB with Mongoose |
| Sign-in | JWT in HTTP-only cookies, passwords hashed with bcrypt |
| Photos and videos | Vercel Blob |
| Email | Nodemailer |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and a MongoDB database.

```bash
git clone https://github.com/MuhammadMahi585/The-Accessories-Emporium.git
cd The-Accessories-Emporium
npm install
```

Create a file named `.env` in the project folder with the settings below, then start the site:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**First admin:** create a normal account on the site, then change that user's `type` from `customer` to `admin` in the database. The Admins page lists every admin and can remove their access.

## Settings

Put these in `.env`. That file is never uploaded to GitHub. Keep it private.

| Name | Needed | What it is for |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Address of the MongoDB database |
| `JWT_SECRET` | Yes | A long random text that protects sign-ins |
| `BLOB_READ_WRITE_TOKEN` | Yes | Saving photos, videos and payment receipts |
| `NEXT_PUBLIC_APP_URL` | When online | The site's own address, used in emails and search results |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | For email | Password reset and review emails |
| `GEMINI_API_KEY` | No | Full answers in the Ask Beat chat. Without it, the chat gives simple built-in answers |
| `SERPER_API_KEY` | No | Finding product photos by name, also for products added from Excel. Make one at [serper.dev](https://serper.dev) |
| `BRAVE_SEARCH_API_KEY` | No | Another service for finding photos, used when `SERPER_API_KEY` is not set |
| `GOOGLE_SITE_VERIFICATION` | No | Google Search Console |
| `NEXT_PUBLIC_GOOGLE_ADS_TAG` | No | Reports each order to Google Ads. The `send_to` value of a Purchase conversion, like `AW-123456789/AbCdEf` |

## Tests

```bash
npm test
```

These cover prices, offers, cash on delivery, payments, form checks, Excel files, search and the visitor count.

## Folders

```
src/app
  api           server routes: products, cart, orders, payments, reviews
  components    pages and parts of the screen
    store       home, shop and product pages
    admin       admin panel
  lib           shared rules: prices, delivery, sign-in, search
  models        database models
tests           automatic tests
assets/readme   pictures used on this page
```

## Put it online

The site runs on Vercel. Import the GitHub repository there, add the settings from the table above, and deploy. Each push to `main` publishes a new version.


