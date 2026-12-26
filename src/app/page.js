import AdminRedirect from "./components/shared/AdminRedirect";
import HomePage from "./components/store/HomePage";
import StoreShell from "./components/store/StoreShell";
import { getCatalog } from "./lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const { products, offers } = await getCatalog();
  return (
    <StoreShell>
      <AdminRedirect />
      <HomePage initial={products} initialOffers={offers} />
    </StoreShell>
  );
}
