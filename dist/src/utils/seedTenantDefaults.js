"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedTenantDefaults = exports.seedTenantUnits = exports.seedTenantFinancialAccounts = exports.DEFAULT_FINANCIAL_ACCOUNTS = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
exports.DEFAULT_FINANCIAL_ACCOUNTS = [
    {
        name: "Cash",
        ar_name: "كاش",
        description: "Cash",
        status: true,
        in_POS: true,
    },
    {
        name: "Visa",
        ar_name: "فيزا",
        description: "Visa",
        status: true,
        in_POS: true,
    },
];
const seedTenantFinancialAccounts = async (tenantDbConnection) => {
    const collectionName = "bankaccounts";
    try {
        await tenantDbConnection.createCollection(collectionName);
    }
    catch {
        // Collection might already exist
    }
    // Link to any existing warehouses if present; empty array on brand-new tenants
    let warehouseIds = [];
    try {
        const warehouses = await tenantDbConnection
            .collection("warehouses")
            .find({}, { projection: { _id: 1 } })
            .toArray();
        warehouseIds = warehouses.map((w) => w._id);
    }
    catch {
        warehouseIds = [];
    }
    const collection = tenantDbConnection.collection(collectionName);
    const now = new Date();
    let insertedCount = 0;
    for (const account of exports.DEFAULT_FINANCIAL_ACCOUNTS) {
        const escapedName = account.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const existing = await collection.findOne({
            name: { $regex: new RegExp(`^${escapedName}$`, "i") },
        });
        if (existing) {
            continue;
        }
        await collection.insertOne({
            _id: new mongoose_1.default.Types.ObjectId(),
            name: account.name,
            ar_name: account.ar_name,
            warehouseId: warehouseIds,
            image: "",
            balance: 0,
            description: account.description,
            status: account.status,
            in_POS: account.in_POS,
            createdAt: now,
            updatedAt: now,
            __v: 0,
        });
        insertedCount++;
    }
    console.log(`[SeedTenantDefaults] Financial accounts checked in "${tenantDbConnection.name}" (${insertedCount} inserted)`);
};
exports.seedTenantFinancialAccounts = seedTenantFinancialAccounts;
const seedTenantUnits = async (tenantDbConnection) => {
    const collectionName = "units";
    try {
        await tenantDbConnection.createCollection(collectionName);
    }
    catch {
        // Collection might already exist
    }
    const collection = tenantDbConnection.collection(collectionName);
    const now = new Date();
    let insertedCount = 0;
    // 1. Seed base units first (Gram, Piece, Liter)
    const baseUnits = [
        {
            code: "G",
            name: "Gram",
            ar_name: "جرام",
            base_unit: null,
            operator: "*",
            operator_value: 1,
            is_base_unit: true,
            status: true,
        },
        {
            code: "PC",
            name: "Piece",
            ar_name: "قطعة",
            base_unit: null,
            operator: "*",
            operator_value: 1,
            is_base_unit: true,
            status: true,
        },
        {
            code: "L",
            name: "Liter",
            ar_name: "لتر",
            base_unit: null,
            operator: "*",
            operator_value: 1,
            is_base_unit: true,
            status: true,
        },
    ];
    let gramId = null;
    for (const unit of baseUnits) {
        const escapedName = unit.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const escapedCode = unit.code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const existing = await collection.findOne({
            $or: [
                { name: { $regex: new RegExp(`^${escapedName}$`, "i") } },
                { code: { $regex: new RegExp(`^${escapedCode}$`, "i") } },
            ],
        });
        if (existing) {
            if (unit.code === "G") {
                gramId = existing._id;
            }
            continue;
        }
        const newId = new mongoose_1.default.Types.ObjectId();
        await collection.insertOne({
            _id: newId,
            ...unit,
            createdAt: now,
            updatedAt: now,
            __v: 0,
        });
        if (unit.code === "G") {
            gramId = newId;
        }
        insertedCount++;
    }
    // 2. Seed derived unit: Kilogram (1 Kilogram = 1000 Grams)
    const existingKg = await collection.findOne({
        $or: [
            { name: { $regex: /^kilogram$/i } },
            { code: { $regex: /^kg$/i } },
        ],
    });
    if (!existingKg) {
        await collection.insertOne({
            _id: new mongoose_1.default.Types.ObjectId(),
            code: "KG",
            name: "Kilogram",
            ar_name: "كيلوجرام",
            base_unit: gramId,
            operator: "*",
            operator_value: gramId ? 1000 : 1,
            is_base_unit: !gramId,
            status: true,
            createdAt: now,
            updatedAt: now,
            __v: 0,
        });
        insertedCount++;
    }
    try {
        await collection.createIndex({ code: 1 }, { unique: true });
        await collection.createIndex({ name: 1 }, { unique: true });
    }
    catch (idxErr) {
        console.warn(`[SeedTenantDefaults] Could not create unique indexes on units: ${idxErr.message}`);
    }
    console.log(`[SeedTenantDefaults] Units checked in "${tenantDbConnection.name}" (${insertedCount} inserted)`);
};
exports.seedTenantUnits = seedTenantUnits;
const seedTenantDefaults = async (tenantDbConnection) => {
    await (0, exports.seedTenantFinancialAccounts)(tenantDbConnection);
    await (0, exports.seedTenantUnits)(tenantDbConnection);
};
exports.seedTenantDefaults = seedTenantDefaults;
