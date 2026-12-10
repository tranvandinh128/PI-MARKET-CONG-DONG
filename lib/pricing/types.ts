
/**
 * PI MARKET CỘNG ĐỒNG
 * CENTRAL PRICING TYPES
 *
 * Nguồn định nghĩa kiểu dữ liệu dùng chung cho toàn bộ
 * hệ thống định giá Pi.
 *
 * Nguyên tắc:
 * - Super Admin quản lý nguồn giá và tỷ giá Pi toàn hệ thống.
 * - Người bán chỉ nhập giá sản phẩm bằng VND.
 * - Hệ thống tự tính giá tương ứng bằng Pi.
 * - Người bán chỉ lựa chọn cách hiển thị giá.
 */

/**
 * Phương thức xác định tỷ giá Pi toàn hệ thống.
 *
 * FIXED:
 * Super Admin thiết lập trực tiếp tỷ giá VND/Pi.
 *
 * OKX_REFERENCE:
 * Tỷ giá Pi được tính từ PI/USDT trên OKX
 * nhân với tỷ giá USDT/VND do Super Admin thiết lập.
 */
export type PricingMode =
    | "FIXED"
    | "OKX_REFERENCE";

/**
 * Cách hiển thị giá sản phẩm.
 *
 * Đây là lựa chọn hiển thị, không phải quyền thiết lập tỷ giá.
 */
export type PriceDisplayMode =
    | "PI"
    | "VND"
    | "BOTH";

/**
 * Quy tắc làm tròn khi chuyển đổi giá VND sang Pi.
 */
export type PricingRoundingMode =
    | "ceil"
    | "floor"
    | "half_up";

/**
 * Cấu hình tỷ giá được sử dụng để tính giá sản phẩm.
 *
 * FIXED:
 * - Chỉ sử dụng fixedVndPerPi.
 *
 * OKX_REFERENCE:
 * - Sử dụng piUsdt.
 * - Sử dụng usdtVnd.
 * - Bắt buộc xác định source.
 *
 * observedAt là thời điểm ghi nhận tỷ giá.
 */
export interface PricingConfig {
    mode: PricingMode;

    fixedVndPerPi?: string;

    piUsdt?: string;

    usdtVnd?: string;

    source?: string;

    observedAt?: string;

    roundingMode?: PricingRoundingMode;
}

/**
 * Kết quả tính toán giá sản phẩm bằng Pi.
 *
 * Các giá trị tiền tệ và tỷ giá được giữ theo
 * định dạng phù hợp với logic tính toán hiện tại.
 */
export interface PiQuote {
    /** Tỷ giá VND tương ứng với 1 Pi. */
    vndPerPi: number;

    /** Giá sản phẩm bằng VND. */
    goodsVnd: number;

    /** Giá sản phẩm bằng Pi. */
    goodsPi: number;

    /** Giá Pi đã định dạng để hiển thị. */
    goodsPiFormatted: string;

    /** Giá Pi biểu diễn dưới dạng số nguyên đã nhân hệ số thập phân. */
    goodsPiScaled: string;

    /** Số chữ số thập phân của Pi. */
    decimals: number;

    /** Quy tắc làm tròn được áp dụng. */
    roundingMode: PricingRoundingMode;

    /** Phương thức định giá đã sử dụng. */
    mode: PricingMode;

    /** Nguồn tỷ giá được sử dụng. */
    source: string;

    /** Thời điểm ghi nhận tỷ giá. */
    observedAt: string;
}
