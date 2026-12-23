"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedTenantDefaults = exports.seedTenantCountryAndCities = exports.DEFAULT_EGYPT_CITIES = exports.seedTenantUnits = exports.seedTenantFinancialAccounts = exports.DEFAULT_FINANCIAL_ACCOUNTS = void 0;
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
exports.DEFAULT_EGYPT_CITIES = [
    { name: "Cairo", ar_name: "القاهرة" },
    { name: "Giza", ar_name: "الجيزة" },
    { name: "Alexandria", ar_name: "الإسكندرية" },
    { name: "Dakahlia", ar_name: "الدقهلية" },
    { name: "Red Sea", ar_name: "البحر الأحمر" },
    { name: "Beheira", ar_name: "البحيرة" },
    { name: "Fayoum", ar_name: "الفيوم" },
    { name: "Gharbia", ar_name: "الغربية" },
    { name: "Ismailia", ar_name: "الإسماعيلية" },
    { name: "Monufia", ar_name: "المنوفية" },
    { name: "Minya", ar_name: "المنيا" },
    { name: "Qalyubia", ar_name: "القليوبية" },
    { name: "New Valley", ar_name: "الوادي الجديد" },
    { name: "Suez", ar_name: "السويس" },
    { name: "Aswan", ar_name: "أسوان" },
    { name: "Assiut", ar_name: "أسيوط" },
    { name: "Beni Suef", ar_name: "بني سويف" },
    { name: "Port Said", ar_name: "بورسعيد" },
    { name: "Damietta", ar_name: "دمياط" },
    { name: "Sharqia", ar_name: "الشرقية" },
    { name: "South Sinai", ar_name: "جنوب سيناء" },
    { name: "Kafr El Sheikh", ar_name: "كفر الشيخ" },
    { name: "Matrouh", ar_name: "مطروح" },
    { name: "Luxor", ar_name: "الأقصر" },
    { name: "Qena", ar_name: "قنا" },
    { name: "North Sinai", ar_name: "شمال سيناء" },
    { name: "Sohag", ar_name: "سوهاج" },
];
const seedTenantCountryAndCities = async (tenantDbConnection) => {
    const countriesCollectionName = "countries";
    const citiesCollectionName = "cities";
    try {
        await tenantDbConnection.createCollection(countriesCollectionName);
    }
    catch {
        // Collection might already exist
    }
    try {
        await tenantDbConnection.createCollection(citiesCollectionName);
    }
    catch {
        // Collection might already exist
    }
    const countriesCol = tenantDbConnection.collection(countriesCollectionName);
    const citiesCol = tenantDbConnection.collection(citiesCollectionName);
    // 1. Seed default country: Egypt
    let egypt = await countriesCol.findOne({
        name: { $regex: /^egypt$/i },
    });
    let egyptId;
    if (egypt) {
        egyptId = egypt._id;
    }
    else {
        const hasDefaultCountry = await countriesCol.findOne({ isDefault: true });
        egyptId = new mongoose_1.default.Types.ObjectId();
        await countriesCol.insertOne({
            _id: egyptId,
            name: "Egypt",
            ar_name: "مصر",
            isDefault: !hasDefaultCountry,
            __v: 0,
        });
    }
    // 2. Seed all 27 Egyptian governorates/cities
    let insertedCities = 0;
    for (const city of exports.DEFAULT_EGYPT_CITIES) {
        const escapedName = city.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const existingCity = await citiesCol.findOne({
            name: { $regex: new RegExp(`^${escapedName}$`, "i") },
        });
        if (existingCity) {
            continue;
        }
        await citiesCol.insertOne({
            _id: new mongoose_1.default.Types.ObjectId(),
            name: city.name,
            ar_name: city.ar_name,
            country: egyptId,
            shipingCost: 0,
            __v: 0,
        });
        insertedCities++;
    }
    try {
        await countriesCol.createIndex({ name: 1 }, { unique: true });
        await citiesCol.createIndex({ name: 1 }, { unique: true });
    }
    catch (idxErr) {
        console.warn(`[SeedTenantDefaults] Could not create unique indexes on countries/cities: ${idxErr.message}`);
    }
    console.log(`[SeedTenantDefaults] Country (Egypt) & cities checked in "${tenantDbConnection.name}" (${insertedCities} cities inserted)`);
};
exports.seedTenantCountryAndCities = seedTenantCountryAndCities;
const seedTenantDefaults = async (tenantDbConnection) => {
    await (0, exports.seedTenantFinancialAccounts)(tenantDbConnection);
    await (0, exports.seedTenantUnits)(tenantDbConnection);
    await (0, exports.seedTenantCountryAndCities)(tenantDbConnection);
};
exports.seedTenantDefaults = seedTenantDefaults;
