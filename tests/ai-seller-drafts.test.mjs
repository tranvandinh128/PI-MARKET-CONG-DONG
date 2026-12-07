import assert from "node:assert/strict";
import { test } from "node:test";
import {
    parseSellerProductDraft,
    SellerDraftValidationError,
} from "../lib/ai/seller-draft.ts";

test("seller draft parser accepts only editable name and description fields", async () => {
    const mockProvider = {
        async generate() {
            return {
                content: JSON.stringify({
                    productName: "  Bình giữ nhiệt  ",
                    shortDescription: "  Bình giữ nhiệt dung tích 500 ml.  ",
                }),
                provider: "mock-test",
                model: "fixture",
            };
        },
    };

    const response = await mockProvider.generate();
    assert.deepEqual(
        parseSellerProductDraft(response.content),
        {
            productName: "Bình giữ nhiệt",
            shortDescription: "Bình giữ nhiệt dung tích 500 ml.",
        },
    );
});

test("seller draft parser rejects invalid data and model-suggested price or stock", () => {
    assert.throws(
        () => parseSellerProductDraft("not-json"),
        (error) =>
            error instanceof SellerDraftValidationError &&
            error.code === "invalid_json",
    );

    assert.throws(
        () =>
            parseSellerProductDraft(
                JSON.stringify({
                    productName: "Sản phẩm",
                    shortDescription: "Mô tả hợp lệ",
                    priceVnd: 1,
                    stock: 100,
                }),
            ),
        (error) =>
            error instanceof SellerDraftValidationError &&
            error.code === "invalid_shape",
    );

    assert.throws(
        () =>
            parseSellerProductDraft(
                JSON.stringify({
                    productName: "x",
                    shortDescription: "Mô tả hợp lệ",
                }),
            ),
        (error) =>
            error instanceof SellerDraftValidationError &&
            error.code === "invalid_product_name",
    );

    assert.throws(
        () =>
            parseSellerProductDraft(
                JSON.stringify({
                    productName: "Sản phẩm hợp lệ",
                    shortDescription: "x".repeat(2001),
                }),
            ),
        (error) =>
            error instanceof SellerDraftValidationError &&
            error.code === "invalid_description",
    );
});
