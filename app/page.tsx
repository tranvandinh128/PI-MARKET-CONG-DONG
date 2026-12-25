"use client";

import { useCallback, useEffect, useState } from "react";
import type { MouseEvent } from "react";
import AuthModal from "../components/AuthModal";


const navigation = [
  { label: "Trang chủ", href: "#trang-chu" },
  { label: "Sản phẩm", href: "#san-pham" },
  { label: "Danh mục", href: "#danh-muc" },
  { label: "Cửa hàng", href: "#cua-hang" },
  { label: "Cộng đồng", href: "#cong-dong" },
  { label: "Nhóm trò chuyện", href: "#nhom-tro-chuyen" },
  { label: "Tin nhắn", href: "#tin-nhan" },
  { label: "Thiện nguyện", href: "#thien-nguyen" },
  { label: "Đăng ký nhu cầu pháo hoa", href: "#phao-hoa" },
  { label: "Tin tức Pi Network", href: "#tin-tuc" },
  { label: "Giỏ hàng", href: "/cart" },
  { label: "Đơn hàng", href: "#don-hang" },
  { label: "Theo dõi vận chuyển", href: "#van-chuyen" },
  { label: "Tài khoản cá nhân", href: "/account" },
  { label: "Trung tâm hỗ trợ khách hàng", href: "#ho-tro" },
];

const categories = [
  { icon: "📱", name: "Điện tử và công nghệ" },
  { icon: "👕", name: "Thời trang" },
  { icon: "🏠", name: "Nhà cửa và đời sống" },
  { icon: "🌾", name: "Thực phẩm và đặc sản" },
  { icon: "💊", name: "Sức khỏe và chăm sóc cá nhân" },
  { icon: "💄", name: "Làm đẹp" },
  { icon: "⚽", name: "Thể thao và du lịch" },
  { icon: "🛍️", name: "Sản phẩm khác" },
];

interface CatalogProduct {
  id: string;
  product_name: string;
  short_description: string | null;
  price_vnd: number;
  pi_pricing_mode: "market_reference" | "seller_fixed" | "both";
  seller_fixed_price_pi: string | null;
  price_pi_market: string | null;
  product_slug: string;
  category_name: string | null;
  shop_name: string;
  primary_image_id: string | null;
}

interface CatalogDemoProduct {
  id: string;
  product_name: string;
  category_name: string;
  description: string;
  icon: string;
  is_demo: true;
}

type CatalogPriceDisplayMode = "PI" | "VND" | "BOTH";

interface CatalogPricing {
  displayMode: CatalogPriceDisplayMode;
  marketRateAvailable: boolean;
  unavailableReason: string | null;
}

type CatalogState =
  | { status: "loading" }
  | { status: "error" }
  | {
      status: "loaded";
      products: CatalogProduct[];
      demoProducts: CatalogDemoProduct[];
      pricing: CatalogPricing;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCatalogProduct(value: unknown): value is CatalogProduct {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.product_name === "string" &&
    (typeof value.short_description === "string" ||
      value.short_description === null) &&
    typeof value.price_vnd === "number" &&
    (value.pi_pricing_mode === "market_reference" ||
      value.pi_pricing_mode === "seller_fixed" ||
      value.pi_pricing_mode === "both") &&
    (typeof value.seller_fixed_price_pi === "string" ||
      value.seller_fixed_price_pi === null) &&
    (typeof value.price_pi_market === "string" ||
      value.price_pi_market === null) &&
    typeof value.product_slug === "string" &&
    (typeof value.category_name === "string" ||
      value.category_name === null) &&
    typeof value.shop_name === "string" &&
    (typeof value.primary_image_id === "string" ||
      value.primary_image_id === null)
  );
}

function isCatalogPricing(value: unknown): value is CatalogPricing {
  if (!isRecord(value)) return false;
  return (
    (value.displayMode === "PI" ||
      value.displayMode === "VND" ||
      value.displayMode === "BOTH") &&
    typeof value.marketRateAvailable === "boolean" &&
    (typeof value.unavailableReason === "string" ||
      value.unavailableReason === null)
  );
}

function isCatalogDemoProduct(value: unknown): value is CatalogDemoProduct {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.product_name === "string" &&
    typeof value.category_name === "string" &&
    typeof value.description === "string" &&
    typeof value.icon === "string" &&
    value.is_demo === true
  );
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

const shortcuts = [
  { icon: "🏪", title: "Gian hàng", detail: "Kết nối người bán", href: "#cua-hang" },
  { icon: "👥", title: "Cộng đồng", detail: "Chia sẻ và kết nối", href: "#cong-dong" },
  { icon: "💛", title: "Thiện nguyện", detail: "Chung tay vì cộng đồng", href: "#thien-nguyen" },
  { icon: "📦", title: "Theo dõi đơn", detail: "Quản lý vận chuyển", href: "#van-chuyen" },
];

const accountModules = [
  { id: "gio-hang", icon: "🛒", title: "Giỏ hàng", text: "Quản lý sản phẩm muốn mua." },
  { id: "don-hang", icon: "📋", title: "Đơn hàng", text: "Theo dõi các đơn mua bán." },
  { id: "van-chuyen", icon: "🚚", title: "Theo dõi vận chuyển", text: "Cập nhật trạng thái giao hàng." },
  { id: "tai-khoan", icon: "👤", title: "Tài khoản cá nhân", text: "Quản lý hồ sơ và phương thức đăng nhập." },
];

export default function Home() {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const [catalogState, setCatalogState] = useState<CatalogState>({
    status: "loading",
  });
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [cartMessage, setCartMessage] = useState("");

  const openAuthModal = (event?: MouseEvent<HTMLAnchorElement>) => {
    event?.preventDefault();
    setIsAuthModalOpen(true);
  };

  const loadCatalog = useCallback(async () => {
    setCatalogState({ status: "loading" });

    try {
      const response = await fetch("/api/products", {
        method: "GET",
        cache: "no-store",
      });
      const data: unknown = await response.json();

      if (
        !response.ok ||
        !isRecord(data) ||
        data.success !== true ||
        !Array.isArray(data.products) ||
        !data.products.every(isCatalogProduct) ||
        !Array.isArray(data.demoProducts) ||
        !data.demoProducts.every(isCatalogDemoProduct) ||
        !isCatalogPricing(data.pricing)
      ) {
        throw new Error("Public catalog request failed.");
      }

      setCatalogState({
        status: "loaded",
        products: data.products,
        demoProducts: data.demoProducts,
        pricing: data.pricing,
      });
    } catch (error) {
      console.error("Could not load public product catalog:", error);
      setCatalogState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  async function handleAddToCart(productId: string) {
    setAddingProductId(productId);
    setCartMessage("");

    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId }),
      });
      const data: unknown = await response.json();

      if (response.status === 401) {
        setCartMessage("Đăng nhập để thêm sản phẩm vào giỏ hàng.");
        openAuthModal();
        return;
      }

      if (
        !response.ok ||
        !isRecord(data) ||
        data.success !== true ||
        typeof data.added !== "boolean"
      ) {
        throw new Error(
          isRecord(data) && typeof data.message === "string"
            ? data.message
            : "Không thể thêm sản phẩm vào giỏ hàng.",
        );
      }

      setCartMessage(
        data.added
          ? "Đã thêm sản phẩm vào giỏ hàng."
          : "Sản phẩm đã có trong giỏ; bạn có thể chỉnh số lượng tại giỏ hàng.",
      );
    } catch (error) {
      setCartMessage(
        error instanceof Error
          ? error.message
          : "Không thể thêm sản phẩm vào giỏ hàng.",
      );
    } finally {
      setAddingProductId(null);
    }
  }

  return (
    <>
      <main
        id="trang-chu"
        className="min-h-screen overflow-x-hidden bg-[#F7F4FA] pb-20 text-[#292238] sm:pb-0"
      >
        {/* Dải thương hiệu */}
        <div className="bg-[#24163D] px-3 py-2 text-center text-xs font-semibold text-white sm:text-sm">
          PI MARKET CỘNG ĐỒNG
          <span className="mx-2 text-[#D9AD55]">✦</span>
          Kết nối mua sắm – Giao thương – Chia sẻ
        </div>

        {/* Header */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#302052] text-white shadow-lg">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">
            <a href="#trang-chu" className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF0CC] text-3xl font-black text-[#302052]">
                π
              </div>
              <div>
                <div className="text-lg font-black tracking-tight sm:text-xl">PI MARKET</div>
                <div className="text-[10px] font-bold tracking-[0.2em] text-[#E8D7AE]">
                  CỘNG ĐỒNG
                </div>
              </div>
            </a>

            <div className="order-3 w-full sm:order-2 sm:flex-1 sm:px-5 lg:max-w-xl">
              <form action="#san-pham" className="flex overflow-hidden rounded-full border border-white/20 bg-white">
                <input
                  type="search"
                  name="q"
                  placeholder="Tìm kiếm sản phẩm, cửa hàng..."
                  aria-label="Tìm kiếm sản phẩm"
                  className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-[#302052] outline-none placeholder:text-[#827A90]"
                />
                <button
                  type="submit"
                  className="bg-[#FFF0CC] px-5 text-sm font-extrabold text-[#302052] transition hover:bg-[#F5DFAE]"
                >
                  Tìm kiếm
                </button>
              </form>
            </div>

            <div className="order-2 flex items-center gap-2 sm:order-3">
              <span className="hidden rounded-md bg-[#C62828] px-2.5 py-1.5 text-[10px] font-black tracking-wide text-white sm:inline-block">
                ROYAL EDITION
              </span>
              <a
                href="#tai-khoan"
                onClick={openAuthModal}
                className="rounded-full border border-white/40 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/10 sm:px-4 sm:text-sm"
              >
                Đăng nhập
              </a>
              <a
                href="/cart"
                className="rounded-full bg-[#FFF0CC] px-3 py-2 text-xs font-extrabold text-[#302052] transition hover:bg-[#F5DFAE] sm:px-4 sm:text-sm"
              >
                🛒 Giỏ hàng
              </a>
              <button
                type="button"
                aria-label={isNavigationOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
                aria-expanded={isNavigationOpen}
                aria-controls="main-navigation-menu"
                onClick={() => setIsNavigationOpen((open) => !open)}
                className="flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-white/40 text-white transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-[#FFF0CC]"
              >
                {isNavigationOpen ? (
                  <span className="text-2xl leading-none">×</span>
                ) : (
                  <>
                    <span className="h-0.5 w-5 rounded-full bg-current" />
                    <span className="h-0.5 w-5 rounded-full bg-current" />
                    <span className="h-0.5 w-5 rounded-full bg-current" />
                  </>
                )}
              </button>
            </div>
          </div>

          {isNavigationOpen && (
            <nav
              id="main-navigation-menu"
              aria-label="Điều hướng chính"
              className="border-t border-white/10 bg-[#24163D] shadow-xl"
            >
              <div className="mx-auto max-h-[70vh] max-w-7xl overflow-y-auto px-4 py-3 sm:px-6 lg:px-8">
                <p className="mb-2 px-3 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#D9AD55]">
                  Danh mục điều hướng
                </p>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
                  {navigation.map((item, index) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsNavigationOpen(false)}
                      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        index === 0
                          ? "bg-[#FFF0CC] text-[#302052]"
                          : "text-white/90 hover:bg-white/10 hover:text-[#FFF0CC]"
                      }`}
                    >
                      <span className="w-6 text-center text-xs font-black text-[#D9AD55]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{item.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            </nav>
          )}
        </header>

        {/* Banner chính */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] text-white">
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[#D9AD55]/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-white/10 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:py-16 lg:grid-cols-2 lg:px-8 lg:py-20">
            <div>
              <span className="mb-5 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-[#FFF0CC] sm:text-sm">
                ✨ HỆ SINH THÁI THƯƠNG MẠI VÀ CỘNG ĐỒNG PI
              </span>
              <h1 className="text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">
                MUA SẮM
                <span className="block text-[#FFF0CC]">THÔNG MINH</span>
                <span className="mt-2 block text-white">KẾT NỐI CỘNG ĐỒNG</span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/90 sm:text-base sm:leading-8">
                Pi Market Cộng Đồng – nền tảng kết nối người mua, người bán,
                cửa hàng và cộng đồng trong một hệ sinh thái thương mại đa tiện ích.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#san-pham"
                  className="rounded-full bg-[#FFF0CC] px-7 py-3.5 text-center text-sm font-extrabold text-[#302052] shadow-lg transition hover:bg-[#F5DFAE]"
                >
                  Khám phá sản phẩm →
                </a>
                <a
                  href="#cua-hang"
                  className="rounded-full border border-white/50 px-7 py-3.5 text-center text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Đăng ký cửa hàng
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-5 text-xs font-medium text-white/85 sm:text-sm">
                <span>✓ Đa cửa hàng</span>
                <span>✓ Kết nối cộng đồng</span>
                <span>✓ Hệ sinh thái Pi</span>
              </div>
            </div>

            <div className="relative mx-auto flex w-full max-w-md items-center justify-center py-5">
              <div className="absolute h-64 w-64 rounded-full bg-[#D9AD55]/20 blur-3xl sm:h-80 sm:w-80" />
              <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-white/25 bg-white/10 shadow-2xl backdrop-blur sm:h-80 sm:w-80">
                <div className="flex h-44 w-44 items-center justify-center rounded-full border-4 border-[#FFF0CC] bg-gradient-to-br from-[#FFF0CC] to-[#D9AD55] text-8xl font-black text-[#302052] shadow-2xl sm:h-56 sm:w-56 sm:text-9xl">
                  π
                </div>
                <div className="absolute -right-2 top-8 rounded-2xl bg-[#FFF0CC] px-4 py-3 text-xs font-extrabold text-[#302052] shadow-xl sm:text-sm">
                  🛍️ Mua sắm
                </div>
                <div className="absolute -bottom-2 left-0 rounded-2xl bg-white px-4 py-3 text-xs font-extrabold text-[#302052] shadow-xl sm:text-sm">
                  🤝 Kết nối cộng đồng
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Lối tắt */}
        <section className="mx-auto grid max-w-7xl grid-cols-1 gap-3 px-4 py-7 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
          {shortcuts.map((item) => (
            <a
              key={item.title}
              href={item.href}
              className="flex items-center gap-4 rounded-2xl border border-[#E5DFED] bg-[#FFF0CC] p-4 shadow-sm transition hover:-translate-y-1 hover:border-[#D9AD55] hover:shadow-md sm:p-5"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/70 text-3xl">
                {item.icon}
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#302052] sm:text-base">{item.title}</h2>
                <p className="mt-1 text-xs text-[#51436D]">{item.detail}</p>
              </div>
            </a>
          ))}
        </section>

        {/* Danh mục */}
        <section id="danh-muc" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-8 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#A47725]">KHÁM PHÁ</p>
              <h2 className="mt-2 text-2xl font-black text-[#302052] sm:text-3xl">Danh mục sản phẩm</h2>
              <p className="mt-2 text-sm text-[#625D70]">Khám phá các ngành hàng trong Pi Market</p>
            </div>
            <a href="#san-pham" className="shrink-0 text-xs font-extrabold text-[#302052] hover:text-[#A47725] sm:text-sm">
              Xem thêm →
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8">
            {categories.map((category) => (
              <a
                key={category.name}
                href="#san-pham"
                className="flex min-h-28 flex-row items-center gap-4 rounded-2xl border border-[#E8D9B9] bg-[#FFF0CC] p-4 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#D9AD55] hover:shadow-md sm:min-h-36 sm:flex-col sm:justify-center sm:gap-3 sm:p-3 sm:text-center"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/70 text-3xl sm:h-16 sm:w-16 sm:text-4xl">
                  {category.icon}
                </span>
                <span className="text-sm font-extrabold leading-5 text-[#302052]">{category.name}</span>
              </a>
            ))}
          </div>
        </section>

        {/* Sản phẩm */}
        <section id="san-pham" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-10 lg:px-8">
          <div className="mb-6">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#A47725]">MUA SẮM</p>
            <h2 className="mt-2 text-2xl font-black text-[#302052] sm:text-3xl">Khám phá sản phẩm</h2>
            <p className="mt-2 text-sm text-[#625D70]">
              Sản phẩm thật chỉ xuất hiện sau khi được duyệt. Nếu danh mục chưa
              có hàng, các thẻ bên dưới chỉ mang tính minh họa.
            </p>
          </div>
          {catalogState.status === "loading" && (
            <p className="rounded-2xl border border-[#E5DFED] bg-white p-6 text-sm text-[#625D70]" aria-live="polite">
              Đang tải sản phẩm…
            </p>
          )}
          {catalogState.status === "error" && (
            <div className="rounded-2xl border border-red-200 bg-white p-6" role="alert">
              <p className="text-sm text-red-700">
                Chưa thể tải danh mục sản phẩm. Vui lòng thử lại.
              </p>
              <button
                type="button"
                onClick={() => void loadCatalog()}
                className="mt-3 text-sm font-bold text-[#302052] underline"
              >
                Thử tải lại
              </button>
            </div>
          )}
          {cartMessage && (
            <p className="mb-4 text-sm text-[#51436D]" aria-live="polite">
              {cartMessage}
            </p>
          )}
          {catalogState.status === "loaded" &&
            (catalogState.products.length === 0 &&
            catalogState.demoProducts.length > 0 ? (
              <div>
                <p className="mb-4 rounded-xl border border-[#E5DFED] bg-white p-4 text-sm leading-6 text-[#625D70]">
                  Chưa có sản phẩm thật được duyệt. Các thẻ dưới đây chỉ để minh
                  họa giao diện, không có giá bán, tồn kho hay chức năng mua hàng.
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {catalogState.demoProducts.map((product) => (
                    <article
                      key={product.id}
                      className="overflow-hidden rounded-2xl border border-dashed border-[#CFC4DE] bg-white"
                    >
                      <div className="flex h-36 items-center justify-center bg-[#EEE8F6] text-6xl">
                        {product.icon}
                      </div>
                      <div className="p-4 sm:p-5">
                        <span className="inline-block rounded-full bg-[#EEE8F6] px-3 py-1 text-[10px] font-extrabold text-[#51436D] sm:text-xs">
                          Minh họa · {product.category_name}
                        </span>
                        <h3 className="mt-3 text-base font-extrabold leading-6 text-[#302052]">
                          {product.product_name}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-[#625D70]">
                          {product.description}
                        </p>
                        <p className="mt-4 border-t border-[#E5DFED] pt-3 text-xs font-bold text-[#777184]">
                          Không bán · Không thêm giỏ hàng
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : catalogState.products.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CFC4DE] bg-white p-8 text-center">
                <p className="text-sm text-[#625D70]">
                  Chưa có sản phẩm đăng bán hoặc nội dung minh họa đang được
                  tắt.
                </p>
                <a
                  href="/account/seller/register"
                  className="mt-5 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#46316D]"
                >
                  Tìm hiểu đăng ký bán hàng
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {catalogState.products.map((product) => (
                  <article
                    key={product.id}
                    className="overflow-hidden rounded-2xl border border-[#E5DFED] bg-white shadow-sm"
                  >
                    <div className="relative flex h-36 items-center justify-center overflow-hidden bg-[#EEE8F6] text-5xl text-[#60468E]">
                      <span aria-hidden="true">◇</span>
                      {product.primary_image_id && (
                        <img
                          src={`/api/products/images/${encodeURIComponent(product.primary_image_id)}`}
                          alt={product.product_name}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      )}
                    </div>
                    <div className="p-4 sm:p-5">
                      <span className="inline-block rounded-full bg-[#EEE8F6] px-3 py-1 text-[10px] font-extrabold text-[#302052] sm:text-xs">
                        {product.category_name ?? "Sản phẩm"}
                      </span>
                      <h3 className="mt-3 text-base font-extrabold leading-6 text-[#302052]">
                        {product.product_name}
                      </h3>
                      {product.short_description && (
                        <p className="mt-2 text-sm leading-6 text-[#625D70]">
                          {product.short_description}
                        </p>
                      )}
                      {catalogState.pricing.displayMode !== "PI" && (
                        <p className="mt-3 font-extrabold text-[#8C641F]">
                          {formatPrice(product.price_vnd)}
                        </p>
                      )}
                      {catalogState.pricing.displayMode !== "VND" && (
                        <div className="mt-2 space-y-1 text-sm font-bold text-[#302052]">
                          {(product.pi_pricing_mode === "market_reference" ||
                            product.pi_pricing_mode === "both") &&
                            (product.price_pi_market ? (
                              <p>
                                Pi tham chiếu: {product.price_pi_market} Pi
                              </p>
                            ) : (
                              <p className="text-xs font-medium text-[#777184]">
                                Giá Pi tham chiếu hiện chưa khả dụng.
                              </p>
                            ))}
                          {(product.pi_pricing_mode === "seller_fixed" ||
                            product.pi_pricing_mode === "both") &&
                            product.seller_fixed_price_pi && (
                              <p>
                                Pi người bán đề xuất:{" "}
                                {product.seller_fixed_price_pi} Pi
                              </p>
                            )}
                        </div>
                      )}
                      <p className="mt-2 border-t border-[#E5DFED] pt-3 text-xs text-[#777184]">
                        Gian hàng: {product.shop_name}
                      </p>
                      <button
                        type="button"
                        disabled={addingProductId !== null}
                        onClick={() => void handleAddToCart(product.id)}
                        className="mt-4 w-full rounded-full bg-[#302052] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#46316D] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {addingProductId === product.id
                          ? "Đang thêm…"
                          : "Thêm vào giỏ"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ))}
        </section>

        {/* Cửa hàng */}
        <section id="cua-hang" className="scroll-mt-28 border-y border-[#E5DFED] bg-white py-12 sm:py-16">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 md:grid-cols-2 md:items-center lg:px-8">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#A47725]">DÀNH CHO ĐỐI TÁC</p>
              <h2 className="mt-3 text-2xl font-black leading-tight text-[#302052] sm:text-3xl">
                Xây dựng cửa hàng của bạn trên Pi Market
              </h2>
              <p className="mt-4 text-sm leading-7 text-[#625D70] sm:text-base">
                Đăng ký trở thành người bán, gửi hồ sơ để Super Admin xét duyệt
                và phát triển gian hàng trong hệ sinh thái Pi Market Cộng Đồng.
              </p>
              <p className="mt-3 text-xs leading-6 text-[#777184]">
                Quy trình đăng ký người bán cần được kết nối với API và hệ thống xét duyệt trước khi hoạt động chính thức.
              </p>
              <a href="#tai-khoan" onClick={openAuthModal} className="mt-6 inline-flex rounded-full bg-[#302052] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#46316D]">
                Tìm hiểu đăng ký bán hàng →
              </a>
            </div>
            <div className="rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-7 text-white shadow-xl sm:p-9">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF0CC] text-4xl">🏪</div>
              <h3 className="mt-5 text-2xl font-black">Gian hàng cộng đồng</h3>
              <p className="mt-3 text-sm leading-7 text-white/90">
                Một nền tảng – nhiều cửa hàng – kết nối người mua và người bán trên cùng một hệ sinh thái.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-2xl">🛍️</div>
                  <p className="mt-2 text-xs font-bold text-white">Người mua</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-2xl">🏬</div>
                  <p className="mt-2 text-xs font-bold text-white">Người bán</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cộng đồng - nền tím hoàng gia */}
        <section id="cong-dong" className="scroll-mt-28 bg-[#F7F4FA] py-9">
          <div className="mx-auto max-w-7xl px-4 lg:px-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-[#A47725]">KẾT NỐI & TIỆN ÍCH</p>
                <h2 className="mt-1 text-2xl font-black text-[#302052] sm:text-3xl">Hệ sinh thái cộng đồng Pi Market</h2>
                <p className="mt-1 text-sm text-[#625D70]">Các tiện ích được nhóm chung tại một khu vực để trang chủ gọn hơn, vẫn giữ đầy đủ nội dung và lối truy cập.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <article id="nhom-tro-chuyen" className="scroll-mt-28 rounded-2xl border border-[#E5DFED] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-2xl">💬</span>
                  <div>
                    <h3 className="font-extrabold text-[#302052]">Nhóm trò chuyện cộng đồng</h3>
                    <p className="text-xs text-[#A47725]">Đang trong lộ trình phát triển</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#625D70]">
                  Khu vực dự kiến tổ chức các nhóm trao đổi theo chủ đề, ngành hàng,
                  địa phương và sở thích của thành viên.
                </p>
                <div className="mt-3 rounded-xl bg-[#F7F4FA] p-3">
                  <p className="text-sm font-bold text-[#302052]">Kết nối thành viên – Giao lưu – Chia sẻ</p>
                  <p className="mt-1 text-xs leading-5 text-[#51436D]">Giao diện giới thiệu – chưa kết nối chức năng trò chuyện trực tiếp.</p>
                </div>
              </article>

              <article id="tin-nhan" className="scroll-mt-28 rounded-2xl border border-[#E5DFED] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-2xl">✉️</span>
                  <div>
                    <h3 className="font-extrabold text-[#302052]">Trung tâm tin nhắn</h3>
                    <p className="text-xs text-[#A47725]">Sẽ triển khai ở giai đoạn tiếp theo</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#625D70]">
                  Khu vực trao đổi riêng giữa người mua, người bán và các thành viên trong cộng đồng Pi Market.
                </p>
              </article>

              <article id="thien-nguyen" className="scroll-mt-28 rounded-2xl border border-[#E5DFED] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-2xl">💛</span>
                  <div>
                    <h3 className="font-extrabold text-[#302052]">Thiện nguyện – Lan tỏa yêu thương</h3>
                    <p className="text-xs text-[#A47725]">Minh bạch – Tự nguyện – Trách nhiệm</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#625D70]">
                  Phân hệ thiện nguyện hướng tới công khai các chiến dịch, khoản đóng góp, thu chi và báo cáo quỹ cộng đồng.
                </p>
                <p className="mt-2 text-xs leading-5 text-[#777184]">
                  Số liệu quỹ và chiến dịch chỉ được hiển thị khi có dữ liệu thực tế đã được xác minh. Mọi khoản thu, chi đã xác nhận sẽ được lưu vết và điều chỉnh bằng bút toán riêng, bảo đảm khả năng kiểm tra.
                </p>
              </article>

              <article id="phao-hoa" className="scroll-mt-28 rounded-2xl border border-[#E5DFED] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-2xl">🎆</span>
                  <div>
                    <h3 className="font-extrabold text-[#302052]">Đăng ký nhu cầu pháo hoa</h3>
                    <p className="text-xs text-[#A47725]">Tiếp nhận nhu cầu</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#625D70]">
                  Giai đoạn đầu chỉ tiếp nhận thông tin nhu cầu đối với sản phẩm pháo hoa hợp pháp. Đây không phải đơn đặt hàng, không xác nhận giao dịch và không phát sinh thanh toán.
                </p>
                <p className="mt-2 text-xs leading-5 text-[#777184]">
                  Chỉ triển khai cung cấp hoặc giao nhận khi sản phẩm, đơn vị cung cấp và quy trình đáp ứng quy định pháp luật. Biểu mẫu đăng ký sẽ được xây dựng ở giai đoạn tiếp theo.
                </p>
              </article>

              <article id="tin-tuc" className="scroll-mt-28 rounded-2xl border border-[#E5DFED] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-2xl">📰</span>
                  <div>
                    <h3 className="font-extrabold text-[#302052]">Tin tức Pi Network</h3>
                    <p className="text-xs text-[#A47725]">Trung tâm thông tin</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#625D70]">
                  Khu vực tin tức sẽ được bổ sung nguồn tin, nội dung và cơ chế cập nhật sau khi hoàn thiện phân hệ.
                </p>
              </article>

              <article className="rounded-2xl border border-[#E5DFED] bg-[#302052] p-4 text-white shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-2xl">🌐</span>
                  <div>
                    <h3 className="font-extrabold">Mạng xã hội & chia sẻ</h3>
                    <p className="text-xs text-[#F3DDAA]">Không gian cộng đồng</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-white/85">
                  Không gian giao lưu, trao đổi và chia sẻ nội dung, hình ảnh giữa các thành viên trong hệ sinh thái Pi Market.
                </p>
                <a href="#cong-dong" className="mt-3 inline-flex text-xs font-bold text-[#FFF0CC] hover:underline">Tìm hiểu cộng đồng ↑</a>
              </article>
            </div>
            <p className="mt-4 text-xs leading-5 text-[#777184]">
              Các chức năng cộng đồng và trò chuyện cần được kết nối với hệ thống dữ liệu và API trước khi hoạt động chính thức.
            </p>
          </div>
        </section>

        {/* Khu vực thành viên: giữ nguyên các lối truy cập cá nhân */}
        <section id="khu-vuc-thanh-vien" className="scroll-mt-28 bg-[#EEE8F6] py-9">
          <div className="mx-auto max-w-7xl px-4 lg:px-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-[#A47725]">QUẢN LÝ CÁ NHÂN</p>
                <h2 className="mt-1 text-2xl font-black text-[#302052] sm:text-3xl">Trung tâm thành viên</h2>
                <p className="mt-1 text-sm text-[#625D70]">Giỏ hàng, đơn hàng, vận chuyển và tài khoản được tập trung tại đây.</p>
              </div>
              <a href="/account" className="text-sm font-bold text-[#8C641F] hover:underline">Mở tài khoản →</a>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {accountModules.map((item) => (
                <a
                  id={item.id}
                  key={item.id}
                  href={item.id === "tai-khoan" ? "/account" : item.id === "gio-hang" ? "/cart" : "#tai-khoan"}
                  onClick={item.id === "tai-khoan" || item.id === "gio-hang" ? undefined : openAuthModal}
                  className="scroll-mt-28 rounded-xl border border-[#E5DFED] bg-white p-4 shadow-sm transition hover:border-[#D9AD55] hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#FFF0CC] text-2xl">{item.icon}</div>
                  <h3 className="mt-2 text-sm font-extrabold text-[#302052]">{item.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-[#625D70]">{item.text}</p>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Hỗ trợ khách hàng */}
        <section id="ho-tro" className="scroll-mt-28 mx-auto max-w-7xl px-4 py-8 lg:px-8">
          <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-5 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-2xl">🎧</span>
              <div>
                <h2 className="text-lg font-black sm:text-xl">Trung tâm hỗ trợ khách hàng</h2>
                <p className="mt-1 text-xs leading-5 text-white/85">Khu vực tiếp nhận câu hỏi, yêu cầu hỗ trợ và phản hồi của thành viên Pi Market Cộng Đồng.</p>
                <p className="mt-1 text-xs font-bold text-[#FFF0CC]">Phân hệ hỗ trợ đang trong lộ trình phát triển.</p>
              </div>
            </div>
            <a href="/ai" className="inline-flex shrink-0 items-center justify-center rounded-full border border-white/50 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/10">
              Xem trạng thái Trợ lý AI →
            </a>
          </div>
        </section>

        {/* GIỚI THIỆU CHỦ DỰ ÁN VÀ QUẢN TRỊ VIÊN */}
        <section
          id="quan-tri-vien"
          className="scroll-mt-28 bg-gradient-to-br from-[#24163D] via-[#302052] to-[#46316D] px-4 py-14 text-white sm:py-16"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-8 max-w-3xl text-center">
              <span className="inline-block rounded-full border border-[#D9AD55]/50 bg-[#FFF0CC]/10 px-4 py-2 text-xs font-bold tracking-widest text-[#FFF0CC]">
                PI MARKET ROYAL
              </span>
              <h2 className="mt-4 text-2xl font-black text-white sm:text-4xl">
                GIỚI THIỆU CHỦ DỰ ÁN
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/85 sm:text-base">
                Thông tin người phụ trách và đầu mối quản trị Pi Market Cộng Đồng.
              </p>
            </div>

            <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl md:grid-cols-[0.8fr_1.2fr]">
              <div className="flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF0CC] to-[#E8D09A] px-6 py-10 text-center">
                <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-white bg-[#302052] text-7xl font-black text-[#FFF0CC] shadow-xl">
                  π
                </div>
                <h3 className="mt-6 text-2xl font-black text-[#302052]">
                  TRẦN VĂN DĨNH
                </h3>
                <p className="mt-2 rounded-full bg-[#C62828] px-4 py-2 text-xs font-bold text-white">
                  CHỦ DỰ ÁN – QUẢN TRỊ CẤP CAO NHẤT
                </p>
                <p className="mt-4 text-sm font-semibold text-[#51436D]">
                  PI MARKET CỘNG ĐỒNG
                </p>
              </div>

              <div className="p-6 sm:p-9">
                <h3 className="text-xl font-black text-[#302052] sm:text-2xl">
                  Thông tin quản trị viên
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#625D70]">
                  Đầu mối tiếp nhận liên hệ, yêu cầu hỗ trợ, đề nghị tham gia
                  và các vấn đề quản trị của nền tảng.
                </p>

                <div className="mt-6 space-y-4">
                  <div className="flex items-start gap-3 border-b border-[#E5DFED] pb-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-xl">👤</span>
                    <div>
                      <p className="text-xs font-semibold text-[#777184]">Họ và tên</p>
                      <p className="mt-1 font-bold text-[#302052]">Trần Văn Dĩnh</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 border-b border-[#E5DFED] pb-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-xl">📍</span>
                    <div>
                      <p className="text-xs font-semibold text-[#777184]">Địa chỉ</p>
                      <p className="mt-1 font-bold text-[#302052]">Thôn Tân Hưng, Thái Ninh, Hưng Yên</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 border-b border-[#E5DFED] pb-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-xl">📞</span>
                    <div>
                      <p className="text-xs font-semibold text-[#777184]">Số điện thoại</p>
                      <a href="tel:0961256384" className="mt-1 inline-block font-bold text-[#302052] hover:text-[#A47725]">
                        0961 256 384 – Gọi điện
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 border-b border-[#E5DFED] pb-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-xl">💬</span>
                    <div>
                      <p className="text-xs font-semibold text-[#777184]">Zalo</p>
                      <p className="mt-1 font-bold text-[#302052]">Trần Văn Dĩnh</p>
                      <p className="mt-1 text-xs text-[#777184]">Liên hệ theo tên tài khoản Zalo</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 border-b border-[#E5DFED] pb-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-xl">🌐</span>
                    <div>
                      <p className="text-xs font-semibold text-[#777184]">Facebook</p>
                      <p className="mt-1 font-bold text-[#302052]">Trần Văn Dĩnh</p>
                      <p className="mt-1 text-xs text-[#777184]">Liên hệ theo tên tài khoản Facebook</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0CC] text-xl">π</span>
                    <div>
                      <p className="text-xs font-semibold text-[#777184]">Pi Network</p>
                      <p className="mt-1 font-bold text-[#302052]">tranvandinh128</p>
                    </div>
                  </div>
                </div>

                <div className="mt-7 rounded-2xl bg-[#FFF0CC] p-4">
                  <p className="text-sm font-extrabold text-[#302052]">
                    Trách nhiệm quản trị và kết nối cộng đồng
                  </p>
                  <p className="mt-2 text-xs leading-6 text-[#51436D]">
                    Tiếp nhận phản hồi, hỗ trợ thành viên, xem xét đề nghị tham gia
                    và phối hợp xử lý các vấn đề liên quan đến hoạt động của Pi Market.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-[#24163D] px-5 pb-8 pt-10 text-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="text-xl font-black text-white">π PI MARKET</div>
              <p className="mt-3 text-sm leading-7 text-white/85">
                Sàn thương mại điện tử đa nhà bán hàng kết hợp mạng xã hội
                và hệ sinh thái cộng đồng Pi.
              </p>
            </div>

            <div>
              <h3 className="font-extrabold text-[#FFF0CC]">Mua sắm</h3>
              <ul className="mt-3 space-y-3 text-sm text-white/85">
                <li><a href="#san-pham" className="hover:text-[#FFF0CC]">Sản phẩm</a></li>
                <li><a href="#danh-muc" className="hover:text-[#FFF0CC]">Danh mục</a></li>
                <li><a href="#cua-hang" className="hover:text-[#FFF0CC]">Cửa hàng</a></li>
                <li><a href="/cart" className="hover:text-[#FFF0CC]">Giỏ hàng</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-extrabold text-[#FFF0CC]">Cộng đồng</h3>
              <ul className="mt-3 space-y-3 text-sm text-white/85">
                <li><a href="#cong-dong" className="hover:text-[#FFF0CC]">Cộng đồng</a></li>
                <li><a href="#nhom-tro-chuyen" className="hover:text-[#FFF0CC]">Nhóm trò chuyện</a></li>
                <li><a href="#tin-nhan" className="hover:text-[#FFF0CC]">Tin nhắn</a></li>
                <li><a href="#thien-nguyen" className="hover:text-[#FFF0CC]">Thiện nguyện</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-extrabold text-[#FFF0CC]">Thông tin</h3>
              <p className="mt-3 text-sm leading-7 text-white/85">
                Pi Market Cộng Đồng
                <br />
                Kết nối – Giao thương – Chia sẻ
              </p>
              <a href="#quan-tri-vien" className="mt-3 inline-block text-sm font-bold text-[#FFF0CC] hover:text-white">
                Giới thiệu quản trị viên →
              </a>
              <br />
              <a href="#ho-tro" className="mt-3 inline-block text-sm font-bold text-[#FFF0CC] hover:text-white">
                Trung tâm hỗ trợ →
              </a>
            </div>
          </div>

          <div className="mx-auto mt-9 max-w-7xl border-t border-white/20 pt-5 text-center text-xs leading-6 text-white/75">
            © {new Date().getFullYear()} Pi Market Cộng Đồng.
            <br />
            Kết nối – Giao thương – Chia sẻ.
          </div>
        </footer>

        {/* Điều hướng điện thoại */}
        <nav
          aria-label="Điều hướng nhanh"
          className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E5DFED] bg-white shadow-[0_-4px_20px_rgba(48,32,82,0.12)] sm:hidden"
        >
          <div className="grid grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)]">
            {[
              { icon: "⌂", label: "Trang chủ", href: "#trang-chu" },
              { icon: "▦", label: "Danh mục", href: "#danh-muc" },
              { icon: "🛍️", label: "Sản phẩm", href: "#san-pham" },
              { icon: "🛒", label: "Giỏ hàng", href: "/cart" },
              { icon: "👤", label: "Tài khoản", href: "/account" },
            ].map((item, index) => (
              <a
                key={item.label}
                href={item.href}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 py-2 text-center transition ${index === 0 ? "text-[#302052]" : "text-[#625D70] hover:text-[#302052]"
                  }`}
              >
                <span className="text-xl font-bold">{item.icon}</span>
                <span className="text-[10px] font-bold">{item.label}</span>
              </a>
            ))}
          </div>
        </nav>
      </main>
      {isAuthModalOpen && (
        <AuthModal
          onClose={() => setIsAuthModalOpen(false)}
          onAuthenticated={() => window.location.assign("/account")}
        />
      )}
    </>
  );
}
