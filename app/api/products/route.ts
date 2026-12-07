import { env } from "cloudflare:workers";
import { listPublicProducts } from "@/lib/catalog/public-products";
import { listDemoProducts } from "@/lib/catalog/demo-products";
import { getPublicPricingSettings } from "@/lib/pricing/settings";

export async function GET(): Promise<Response> {
    try {
        const pricing = await getPublicPricingSettings(env.YEUPI_DB);
        const products = await listPublicProducts(env.YEUPI_DB, pricing);
        const demoProducts =
            products.length === 0
                ? (await listDemoProducts(env.YEUPI_DB)).map((product) => ({
                      id: product.id,
                      product_name: product.product_name,
                      category_name: product.category_name,
                      description: product.description,
                      icon: product.icon,
                      is_demo: true,
                  }))
                : [];
        return Response.json(
            {
                success: true,
                products,
                demoProducts,
                pricing: {
                    displayMode: pricing.displayMode,
                    marketRateAvailable: pricing.rate !== null,
                    unavailableReason: pricing.unavailableReason,
                },
            },
            {
                headers: {
                    "Cache-Control": "no-store",
                },
            },
        );
    } catch (error) {
        console.error("Public product catalog query failed:", error);
        return Response.json(
            {
                success: false,
                message: "Danh mục sản phẩm hiện chưa thể tải.",
                code: "CATALOG_UNAVAILABLE",
            },
            {
                status: 503,
                headers: {
                    "Cache-Control": "no-store",
                },
            },
        );
    }
}
