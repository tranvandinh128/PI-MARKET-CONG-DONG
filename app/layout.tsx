
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "PI MARKET CỘNG ĐỒNG",
    template: "%s | PI MARKET CỘNG ĐỒNG",
  },
  description:
    "Pi Market Cộng Đồng – Sàn thương mại điện tử đa nhà bán hàng kết hợp mạng xã hội, giao lưu, thiện nguyện và kết nối cộng đồng Pi Network.",
  applicationName: "PI MARKET CỘNG ĐỒNG",
  keywords: [
    "Pi Market",
    "Pi Network",
    "thương mại điện tử",
    "cộng đồng Pi",
    "mua sắm bằng Pi",
    "thiện nguyện",
  ],
  openGraph: {
    title: "PI MARKET CỘNG ĐỒNG",
    description:
      "Kết nối mua sắm, kinh doanh và cộng đồng Pi Network.",
    siteName: "PI MARKET CỘNG ĐỒNG",
    locale: "vi_VN",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
