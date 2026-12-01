import logging
import random
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.security import hash_password
from app.database import init_database_indexes

logger = logging.getLogger("forecastflow.seed")

DEMO_USER_EMAIL = "rahul@kirana.com"
DEMO_USER_NAME = "Rahul (Rahul Kirana & General Store)"
DEMO_PASSWORD_PLAIN = "Password123"

# Also support current user email if needed
CURRENT_USER_EMAIL = "kurmasiddartha@gmail.com"

# Verified public high-resolution e-commerce packshots
PRODUCT_IMAGE_MAP = {
    "PROD-MAGGI-70": "https://www.bbassets.com/media/uploads/p/l/266160_33-maggi-masala-instant-noodles-vegetarian.jpg",
    "PROD-YIPPEE-65": "https://www.bbassets.com/media/uploads/p/l/287005_20-sunfeast-yippee-magic-masala-noodles.jpg",
    "PROD-LAYS-MAGIC": "https://www.bbassets.com/media/uploads/p/l/102750_22-lays-potato-chips-indias-magic-masala.jpg",
    "PROD-KURKURE-45": "https://www.bbassets.com/media/uploads/p/l/102761_20-kurkure-namkeen-masala-munch.jpg",
    "PROD-PARLEG-100": "https://www.bbassets.com/media/uploads/p/l/1203928_2-parle-biscuits-gluco-gold.jpg",
    "PROD-OREO-120": "https://www.bbassets.com/media/uploads/p/l/40364575_2-cadbury-oreo-golden-vanilla-flavour-cookie-creme-sandwich-biscuit.jpg",
    "PROD-DAIRYMILK-50": "https://www.bbassets.com/media/uploads/p/l/281026_26-cadbury-dairy-milk-chocolate.jpg",
    "PROD-STING-250": "https://www.bbassets.com/media/uploads/p/l/40113908_5-sting-energy-drink.jpg",
    "PROD-THUMSUP-300": "https://www.bbassets.com/media/uploads/p/l/40204558_3-thums-up-soft-drink.jpg",
    "PROD-REDBULL-250": "https://www.bbassets.com/media/uploads/p/l/40362689_1-red-bull-the-pink-edition-white-peach-flavour-energy-drink.jpg",
    "PROD-NESCAFE-25": "https://www.bbassets.com/media/uploads/p/l/267376_7-nescafe-classic-100-pure-instant-coffee.jpg",
    "PROD-MILK-500": "https://www.bbassets.com/media/uploads/p/l/306926_6-amul-homogenised-toned-milk.jpg",
    "PROD-BREAD-400": "https://www.bbassets.com/media/uploads/p/l/40004461_6-modern-white-bread.jpg",
    "PROD-PEN-REYNOLDS": "https://www.bbassets.com/media/uploads/p/l/40192803_2-reynolds-045-carbure-ball-pen-blue.jpg",
    "PROD-FEVIKWIK-1G": "https://www.bbassets.com/media/uploads/p/l/40087825_8-pidilite-fevikwik-sm-one-drop-instant-adhesive.jpg",
    "PROD-ATTA-5KG": "https://www.bbassets.com/media/uploads/p/l/40127506_10-aashirvaad-shudh-chakki-atta.jpg",
    "PROD-OIL-1L": "https://www.bbassets.com/media/uploads/p/l/274145_21-fortune-sun-lite-sunflower-refined-oil.jpg",
    "PROD-SUGAR-1KG": "https://www.bbassets.com/media/uploads/p/l/40253563_2-madhur-sugar-pure-hygienic-fine-grain-natural-sulphur-free.jpg",
    "PROD-SALT-1KG": "https://www.bbassets.com/media/uploads/p/l/241600_11-tata-salt-iodized.jpg",
    "PROD-DOVE-75": "https://www.bbassets.com/media/uploads/p/l/40016743_18-dove-cream-beauty-bathing-bar.jpg",
    "PROD-COLGATE-100": "https://www.bbassets.com/media/uploads/p/l/40186855_19-colgate-strong-teeth-anticavity-toothpaste-with-amino-shakti-formula-provides-fresher-breath.jpg",
    "PROD-RAZOR-GILLETTE": "https://www.bbassets.com/media/uploads/p/l/100028078_4-gillette-vector.jpg",
}


async def seed_siddu_shop_data(db: AsyncIOMotorDatabase) -> Dict[str, Any]:
    """Wipes operational test data and seeds a full, realistic Kirana store catalog,
    suppliers, categories, and 35 days of student & neighborhood customer sales."""
    logger.info("Starting seed process for Rahul Kirana & General Store...")

    now = datetime.now(timezone.utc)

    # 1. Ensure Demo User Accounts exist and have active credentials
    hashed_pwd = hash_password(DEMO_PASSWORD_PLAIN)
    
    # Rahul Demo User
    await db.users.update_one(
        {"email": DEMO_USER_EMAIL},
        {
            "$set": {
                "email": DEMO_USER_EMAIL,
                "full_name": DEMO_USER_NAME,
                "hashed_password": hashed_pwd,
                "role": "admin",
                "is_active": True,
                "updated_at": now,
            },
            "$setOnInsert": {"created_at": now},
        },
        upsert=True,
    )

    # Also keep legacy siddu@kirana.com synced with Rahul name in case cached tokens or autofill are used
    await db.users.update_one(
        {"email": "siddu@kirana.com"},
        {
            "$set": {
                "full_name": DEMO_USER_NAME,
                "hashed_password": hashed_pwd,
                "role": "admin",
                "is_active": True,
                "updated_at": now,
            },
        },
        upsert=False,
    )
    
    # Also ensure kurmasiddartha@gmail.com is set up with the same password so currently logged in session works
    await db.users.update_one(
        {"email": CURRENT_USER_EMAIL},
        {
            "$set": {
                "email": CURRENT_USER_EMAIL,
                "full_name": "Kurma Siddartha (Rahul Kirana)",
                "hashed_password": hashed_pwd,
                "role": "admin",
                "is_active": True,
                "updated_at": now,
            },
            "$setOnInsert": {"created_at": now},
        },
        upsert=True,
    )

    # 2. Clear previous operational collections
    collections_to_clear = [
        "products",
        "categories",
        "suppliers",
        "sales",
        "purchases",
        "stock_movements",
        "forecasts",
        "recommendations",
    ]
    for coll in collections_to_clear:
        await db[coll].delete_many({})

    # 3. Seed Suppliers
    supplier_defs = [
        {
            "name": "Metro Mandi Super-Wholesale",
            "contact_name": "Ramesh Bhai",
            "email": "metro.mandi.orders@gmail.com",
            "phone": "+91 98450 11223",
            "address": "Yard 4, APMC Market Yard, Outer Ring Road",
            "lead_time_days": 3,
        },
        {
            "name": "Local Dairy & Bakery Morning Route",
            "contact_name": "Suresh Dairy",
            "email": "suresh.dairy.supply@gmail.com",
            "phone": "+91 98450 22334",
            "address": "Shop 12, Cooperative Milk Union Center",
            "lead_time_days": 1,
        },
        {
            "name": "Balaji Snacks & Cold Beverages Agency",
            "contact_name": "Vicky Bhai",
            "email": "balaji.fmcg.agency@gmail.com",
            "phone": "+91 98450 33445",
            "address": "Industrial Area, Near Metro Depot",
            "lead_time_days": 2,
        },
        {
            "name": "Campus Stationery & Essentials Depot",
            "contact_name": "Rajesh Kumar",
            "email": "campus.stationery.depot@gmail.com",
            "phone": "+91 98450 44556",
            "address": "Opposite University Gate 2, College Road",
            "lead_time_days": 2,
        },
    ]

    suppliers_map: Dict[str, ObjectId] = {}
    for s_def in supplier_defs:
        s_doc = {**s_def, "created_at": now, "updated_at": now}
        res = await db.suppliers.insert_one(s_doc)
        suppliers_map[s_def["name"]] = res.inserted_id

    # 4. Seed Categories
    category_defs = [
        {
            "name": "Instant Foods & Snacks",
            "description": "Maggi, noodles, chips, namkeen & biscuits popular with students & evening counter rush.",
        },
        {
            "name": "Cold Beverages & Energy Drinks",
            "description": "Sting, Thums Up, fruit drinks, and cold cans chilled in counter deep freezer.",
        },
        {
            "name": "Daily Dairy & Bakery",
            "description": "Fresh morning milk pouches, farm eggs, curd cups, bread loaves, and butter.",
        },
        {
            "name": "Student Stationery",
            "description": "Exam pens, ruled long registers, adhesive, erasers & last-minute study essentials.",
        },
        {
            "name": "Kitchen Staples & Groceries",
            "description": "Atta bags, cooking oil pouches, toor dal, sugar, salt & daily cooking necessities.",
        },
        {
            "name": "Personal Care & Hygiene",
            "description": "Shampoo sachets, bathing soaps, toothpastes, razor blades, and daily essentials.",
        },
    ]

    categories_map: Dict[str, ObjectId] = {}
    for c_def in category_defs:
        c_doc = {**c_def, "created_at": now, "updated_at": now}
        res = await db.categories.insert_one(c_doc)
        categories_map[c_def["name"]] = res.inserted_id

    # 5. Seed Products specifically tailored for Siddu Kirana Store (Students & Neighborhood)
    product_catalogs = [
        # --- INSTANT FOODS & SNACKS ---
        {
            "sku": "PROD-MAGGI-70",
            "name": "Maggi 2-Minute Masala Instant Noodles 70g",
            "description": "Highest velocity student staple. Consumed daily for lunch, evening snack, and midnight study sessions.",
            "category": "Instant Foods & Snacks",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 11.50,
            "selling_price": 14.00,
            "current_stock": 65,
            "reorder_point": 30,
            "target_stock_level": 120,
            "safety_stock": 25,
            "daily_velocity_mean": 18,
        },
        {
            "sku": "PROD-YIPPEE-65",
            "name": "Sunfeast Yippee Magic Masala Noodles 65g",
            "description": "Popular non-sticky noodle alternative with high repeat counter sales.",
            "category": "Instant Foods & Snacks",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 10.00,
            "selling_price": 12.00,
            "current_stock": 28,
            "reorder_point": 20,
            "target_stock_level": 60,
            "safety_stock": 15,
            "daily_velocity_mean": 8,
        },
        {
            "sku": "PROD-LAYS-MAGIC",
            "name": "Lays India's Magic Masala Chips 50g",
            "description": "Crispy blue packet chips, popular evening counter snack with tea or cold drink.",
            "category": "Instant Foods & Snacks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "pack",
            "cost_price": 16.50,
            "selling_price": 20.00,
            "current_stock": 24,
            "reorder_point": 18,
            "target_stock_level": 60,
            "safety_stock": 12,
            "daily_velocity_mean": 10,
        },
        {
            "sku": "PROD-KURKURE-45",
            "name": "Kurkure Masala Munch 45g",
            "description": "Spicy puffed snack packet favorite among hostel students.",
            "category": "Instant Foods & Snacks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "pack",
            "cost_price": 16.50,
            "selling_price": 20.00,
            "current_stock": 19,
            "reorder_point": 15,
            "target_stock_level": 50,
            "safety_stock": 10,
            "daily_velocity_mean": 9,
        },
        {
            "sku": "PROD-PARLEG-100",
            "name": "Parle-G Gold Glucose Biscuits 100g",
            "description": "Evergreen tea-time biscuit sold in bulk every morning and evening.",
            "category": "Instant Foods & Snacks",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 8.50,
            "selling_price": 10.00,
            "current_stock": 55,
            "reorder_point": 25,
            "target_stock_level": 100,
            "safety_stock": 20,
            "daily_velocity_mean": 14,
        },
        {
            "sku": "PROD-OREO-120",
            "name": "Cadbury Oreo Vanilla Cream Biscuits 120g",
            "description": "Dark chocolate sandwich biscuit with vanilla cream.",
            "category": "Instant Foods & Snacks",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 29.00,
            "selling_price": 35.00,
            "current_stock": 16,
            "reorder_point": 12,
            "target_stock_level": 40,
            "safety_stock": 8,
            "daily_velocity_mean": 4,
        },
        {
            "sku": "PROD-DAIRYMILK-50",
            "name": "Cadbury Dairy Milk Chocolate Bar 50g",
            "description": "Smooth milk chocolate bar displayed directly on the front checkout glass counter.",
            "category": "Instant Foods & Snacks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "bar",
            "cost_price": 38.00,
            "selling_price": 45.00,
            "current_stock": 0,  # OUT OF STOCK!
            "reorder_point": 15,
            "target_stock_level": 45,
            "safety_stock": 10,
            "daily_velocity_mean": 7,
        },

        # --- BEVERAGES & ENERGY DRINKS ---
        {
            "sku": "PROD-STING-250",
            "name": "Sting Energy Drink Pet Bottle 250ml",
            "description": "Massive student hit drink. Red color sweet caffeinated energy drink flying off counter.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "bottle",
            "cost_price": 16.20,
            "selling_price": 20.00,
            "current_stock": 4,  # CRITICAL LOW STOCK!
            "reorder_point": 24,
            "target_stock_level": 96,
            "safety_stock": 18,
            "daily_velocity_mean": 16,
        },
        {
            "sku": "PROD-THUMSUP-300",
            "name": "Thums Up Toofani Carbonated Can 300ml",
            "description": "Strong cola beverage popular after college hours and sports.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "can",
            "cost_price": 32.00,
            "selling_price": 40.00,
            "current_stock": 3,  # CRITICAL STOCKOUT RISK!
            "reorder_point": 18,
            "target_stock_level": 50,
            "safety_stock": 10,
            "daily_velocity_mean": 6,
        },
        {
            "sku": "PROD-REDBULL-250",
            "name": "Red Bull Energy Drink Premium Can 250ml",
            "description": "Expensive imported energy drink. Very slow counter movement compared to ₹20 Sting.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "can",
            "cost_price": 98.00,
            "selling_price": 125.00,
            "current_stock": 40,  # DEAD STOCK / OVERSTOCK!
            "reorder_point": 8,
            "target_stock_level": 20,
            "safety_stock": 4,
            "daily_velocity_mean": 0.3,
        },
        {
            "sku": "PROD-NESCAFE-25",
            "name": "Nescafe Classic 100% Pure Instant Coffee 25g",
            "description": "Glass jar instant coffee for students studying overnight.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "jar",
            "cost_price": 82.00,
            "selling_price": 95.00,
            "current_stock": 7,  # LOW STOCK
            "reorder_point": 10,
            "target_stock_level": 30,
            "safety_stock": 6,
            "daily_velocity_mean": 3,
        },

        # --- DAILY DAIRY & BAKERY ---
        {
            "sku": "PROD-MILK-500",
            "name": "Amul Taaza Homogenised Toned Milk 500ml",
            "description": "Daily staple milk pouch for tea, coffee, and hostel breakfast.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "pouch",
            "cost_price": 25.00,
            "selling_price": 28.00,
            "current_stock": 25,
            "reorder_point": 20,
            "target_stock_level": 60,
            "safety_stock": 15,
            "daily_velocity_mean": 18,
        },
        {
            "sku": "PROD-EGGS-6",
            "name": "Fresh Farm White Eggs (Carton of 6)",
            "description": "Quick high-protein breakfast and post-workout staple for gymgoers & students.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "carton",
            "cost_price": 35.00,
            "selling_price": 42.00,
            "current_stock": 5,  # REORDER SOON
            "reorder_point": 15,
            "target_stock_level": 40,
            "safety_stock": 10,
            "daily_velocity_mean": 8,
        },
        {
            "sku": "PROD-BREAD-400",
            "name": "Modern White Sliced Sandwich Bread 400g",
            "description": "Soft sliced sandwich bread loaf.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "loaf",
            "cost_price": 30.00,
            "selling_price": 35.00,
            "current_stock": 14,
            "reorder_point": 12,
            "target_stock_level": 35,
            "safety_stock": 8,
            "daily_velocity_mean": 7,
        },
        {
            "sku": "PROD-CURD-200",
            "name": "Milky Mist Cup Curd Dahi 200g",
            "description": "Chilled pasteurized cup curd for lunch accompaniment.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "cup",
            "cost_price": 21.00,
            "selling_price": 25.00,
            "current_stock": 18,
            "reorder_point": 12,
            "target_stock_level": 35,
            "safety_stock": 6,
            "daily_velocity_mean": 5,
        },

        # --- STUDENT STATIONERY ---
        {
            "sku": "PROD-NOTEBOOK-160",
            "name": "Classmate Long Notebook Ruled 160 Pages",
            "description": "Standard college register notebook with index and smooth page writing surface.",
            "category": "Student Stationery",
            "supplier": "Campus Stationery & Essentials Depot",
            "unit": "book",
            "cost_price": 42.00,
            "selling_price": 55.00,
            "current_stock": 35,
            "reorder_point": 20,
            "target_stock_level": 70,
            "safety_stock": 15,
            "daily_velocity_mean": 7,
        },
        {
            "sku": "PROD-PEN-REYNOLDS",
            "name": "Reynolds 045 Fine Carbure Ballpoint Pen Blue",
            "description": "Iconic blue exam ballpen. Sold individually at the counter.",
            "category": "Student Stationery",
            "supplier": "Campus Stationery & Essentials Depot",
            "unit": "pcs",
            "cost_price": 7.00,
            "selling_price": 10.00,
            "current_stock": 70,
            "reorder_point": 30,
            "target_stock_level": 150,
            "safety_stock": 25,
            "daily_velocity_mean": 12,
        },
        {
            "sku": "PROD-FEVIKWIK-1G",
            "name": "Fevikwik Instant Adhesive Drop 1g Tube",
            "description": "Instant 1-second glue drop packet mounted near billing counter.",
            "category": "Student Stationery",
            "supplier": "Campus Stationery & Essentials Depot",
            "unit": "tube",
            "cost_price": 4.10,
            "selling_price": 5.00,
            "current_stock": 45,
            "reorder_point": 20,
            "target_stock_level": 100,
            "safety_stock": 15,
            "daily_velocity_mean": 6,
        },

        # --- KITCHEN STAPLES & GROCERIES ---
        {
            "sku": "PROD-ATTA-5KG",
            "name": "Aashirvaad Shudh Chakki Whole Wheat Atta 5kg",
            "description": "Premium 100% MP whole wheat flour. Core grocery purchase for residential families.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "bag",
            "cost_price": 215.00,
            "selling_price": 250.00,
            "current_stock": 12,
            "reorder_point": 8,
            "target_stock_level": 25,
            "safety_stock": 5,
            "daily_velocity_mean": 2,
        },
        {
            "sku": "PROD-OIL-1L",
            "name": "Fortune Sunlite Refined Sunflower Oil 1L Pouch",
            "description": "Light, refined cooking oil with natural vitamin E.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pouch",
            "cost_price": 115.00,
            "selling_price": 135.00,
            "current_stock": 15,
            "reorder_point": 10,
            "target_stock_level": 30,
            "safety_stock": 6,
            "daily_velocity_mean": 3,
        },
        {
            "sku": "PROD-TOORDAL-1KG",
            "name": "Tata Sampann Unpolished Toor Dal 1kg",
            "description": "High protein pulse unpolished without water/marble powder.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "kg",
            "cost_price": 142.00,
            "selling_price": 165.00,
            "current_stock": 11,
            "reorder_point": 8,
            "target_stock_level": 25,
            "safety_stock": 5,
            "daily_velocity_mean": 2,
        },
        {
            "sku": "PROD-SUGAR-1KG",
            "name": "Madhur Pure & Hygienic Refined Sugar 1kg",
            "description": "Sulphur-free clean sparkling white sugar granules.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "kg",
            "cost_price": 42.00,
            "selling_price": 48.00,
            "current_stock": 28,
            "reorder_point": 15,
            "target_stock_level": 50,
            "safety_stock": 10,
            "daily_velocity_mean": 4,
        },
        {
            "sku": "PROD-SALT-1KG",
            "name": "Tata Salt Vacuum Evaporated Iodised Salt 1kg",
            "description": "Desh ka namak. Essential cooking salt packet with iodine.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "kg",
            "cost_price": 23.00,
            "selling_price": 28.00,
            "current_stock": 32,
            "reorder_point": 15,
            "target_stock_level": 50,
            "safety_stock": 10,
            "daily_velocity_mean": 3,
        },

        # --- PERSONAL CARE ---
        {
            "sku": "PROD-DOVE-75",
            "name": "Dove Cream Beauty Bathing Bar 75g",
            "description": "Moisturizing beauty cream bathing soap.",
            "category": "Personal Care & Hygiene",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "bar",
            "cost_price": 48.00,
            "selling_price": 58.00,
            "current_stock": 18,
            "reorder_point": 10,
            "target_stock_level": 30,
            "safety_stock": 6,
            "daily_velocity_mean": 2,
        },
        {
            "sku": "PROD-COLGATE-100",
            "name": "Colgate Strong Teeth Dental Paste 100g",
            "description": "Amino shakti calcium formula dental toothpaste.",
            "category": "Personal Care & Hygiene",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "tube",
            "cost_price": 54.00,
            "selling_price": 65.00,
            "current_stock": 16,
            "reorder_point": 10,
            "target_stock_level": 30,
            "safety_stock": 6,
            "daily_velocity_mean": 2,
        },
        {
            "sku": "PROD-RAZOR-GILLETTE",
            "name": "Gillette Vector Plus Manual Shaving Razor",
            "description": "Twin blade razor handle with lubricating strip. Very slow turnover.",
            "category": "Personal Care & Hygiene",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 68.00,
            "selling_price": 85.00,
            "current_stock": 30,  # OVERSTOCK
            "reorder_point": 6,
            "target_stock_level": 15,
            "safety_stock": 3,
            "daily_velocity_mean": 0.2,
        },

        # --- ADDITIONAL UNIQUE PRODUCTS (29 NEW SKUs) ---
        # Instant Foods & Snacks (+5)
        {
            "sku": "PROD-GOODDAY-75",
            "name": "Britannia Good Day Butter Cookies 75g",
            "description": "Rich cashew-butter baked cookies popular with evening tea and campus break rush.",
            "category": "Instant Foods & Snacks",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 16.00,
            "selling_price": 20.00,
            "current_stock": 42,
            "reorder_point": 18,
            "target_stock_level": 80,
            "safety_stock": 12,
            "daily_velocity_mean": 10,
        },
        {
            "sku": "PROD-BHUJIA-200",
            "name": "Haldiram's Aloo Bhujia Namkeen 200g",
            "description": "Crispy spiced potato sev namkeen pouch shared in hostels and family snacks.",
            "category": "Instant Foods & Snacks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "pack",
            "cost_price": 42.00,
            "selling_price": 50.00,
            "current_stock": 22,
            "reorder_point": 12,
            "target_stock_level": 45,
            "safety_stock": 8,
            "daily_velocity_mean": 6,
        },
        {
            "sku": "PROD-DARKFANTASY-75",
            "name": "Sunfeast Dark Fantasy Choco Fills 75g",
            "description": "Molten chocolate center-filled gourmet cookies for impulse counter purchases.",
            "category": "Instant Foods & Snacks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "pack",
            "cost_price": 29.00,
            "selling_price": 35.00,
            "current_stock": 6,  # LOW STOCK
            "reorder_point": 12,
            "target_stock_level": 36,
            "safety_stock": 8,
            "daily_velocity_mean": 5,
        },
        {
            "sku": "PROD-POPCORN-90",
            "name": "ACT II Golden Sizzle Butter Popcorn 90g",
            "description": "3-minute hot butter microwave/pan popcorn pouch for movie nights.",
            "category": "Instant Foods & Snacks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "pack",
            "cost_price": 28.00,
            "selling_price": 35.00,
            "current_stock": 18,
            "reorder_point": 10,
            "target_stock_level": 40,
            "safety_stock": 6,
            "daily_velocity_mean": 4,
        },
        {
            "sku": "PROD-KITKAT-38",
            "name": "Nestle KitKat 4-Finger Wafer Chocolate 38.5g",
            "description": "Crispy cocoa wafer bar stocked right beside the billing counter.",
            "category": "Instant Foods & Snacks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "bar",
            "cost_price": 25.00,
            "selling_price": 30.00,
            "current_stock": 0,  # OUT OF STOCK
            "reorder_point": 15,
            "target_stock_level": 50,
            "safety_stock": 10,
            "daily_velocity_mean": 8,
        },

        # Cold Beverages & Energy Drinks (+5)
        {
            "sku": "PROD-MAAZA-600",
            "name": "Maaza Mango Fruit Drink PET Bottle 600ml",
            "description": "Thick Alphonso mango drink bottle favored during warm afternoons.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "bottle",
            "cost_price": 33.00,
            "selling_price": 40.00,
            "current_stock": 26,
            "reorder_point": 14,
            "target_stock_level": 54,
            "safety_stock": 10,
            "daily_velocity_mean": 7,
        },
        {
            "sku": "PROD-SPRITE-300",
            "name": "Sprite Lemon-Lime Refreshing Can 300ml",
            "description": "Chilled clear lemon-lime soda can kept in the front glass cooler.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "can",
            "cost_price": 32.00,
            "selling_price": 40.00,
            "current_stock": 19,
            "reorder_point": 12,
            "target_stock_level": 48,
            "safety_stock": 8,
            "daily_velocity_mean": 6,
        },
        {
            "sku": "PROD-FROOTI-160",
            "name": "Parle Frooti Mango Tetra Pack 160ml",
            "description": "Affordable ₹10 mango tetra pack with straw for quick student refreshment.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Balaji Snacks & Cold Beverages Agency",
            "unit": "pack",
            "cost_price": 8.20,
            "selling_price": 10.00,
            "current_stock": 48,
            "reorder_point": 24,
            "target_stock_level": 96,
            "safety_stock": 16,
            "daily_velocity_mean": 13,
        },
        {
            "sku": "PROD-LASSI-200",
            "name": "Amul Rose Lassi Tetra Pack 200ml",
            "description": "Chilled sweetened rose-flavored yogurt drink for afternoon cooldown.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "pack",
            "cost_price": 16.50,
            "selling_price": 20.00,
            "current_stock": 5,  # LOW STOCK
            "reorder_point": 15,
            "target_stock_level": 45,
            "safety_stock": 10,
            "daily_velocity_mean": 6,
        },
        {
            "sku": "PROD-TAJTEA-100",
            "name": "Brooke Bond Taj Mahal Tea Carton 100g",
            "description": "Rich Assam black tea leaf carton for daily household & hostel chai.",
            "category": "Cold Beverages & Energy Drinks",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "box",
            "cost_price": 68.00,
            "selling_price": 80.00,
            "current_stock": 14,
            "reorder_point": 8,
            "target_stock_level": 25,
            "safety_stock": 5,
            "daily_velocity_mean": 2,
        },

        # Daily Dairy & Bakery (+5)
        {
            "sku": "PROD-BUTTER-100",
            "name": "Amul Pasteurised Salted Butter 100g",
            "description": "Classic salted butter block paired daily with bread and pav.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "pack",
            "cost_price": 50.00,
            "selling_price": 58.00,
            "current_stock": 16,
            "reorder_point": 10,
            "target_stock_level": 35,
            "safety_stock": 8,
            "daily_velocity_mean": 5,
        },
        {
            "sku": "PROD-PANEER-200",
            "name": "Amul Malai Fresh Paneer Block 200g",
            "description": "Soft cottage cheese block in vacuum pack for evening dinners.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "pack",
            "cost_price": 78.00,
            "selling_price": 92.00,
            "current_stock": 9,
            "reorder_point": 8,
            "target_stock_level": 25,
            "safety_stock": 5,
            "daily_velocity_mean": 4,
        },
        {
            "sku": "PROD-CHEESE-100",
            "name": "Britannia Cheese Slices 5-Pack 100g",
            "description": "Individually wrapped processed cheese slices for hostel sandwiches.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "pack",
            "cost_price": 72.00,
            "selling_price": 85.00,
            "current_stock": 11,
            "reorder_point": 6,
            "target_stock_level": 22,
            "safety_stock": 4,
            "daily_velocity_mean": 2.5,
        },
        {
            "sku": "PROD-PAV-250",
            "name": "Harvest Gold Ladi Pav Soft Buns 250g",
            "description": "Freshly baked 6-bun ladi pav pack delivered every morning.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "pack",
            "cost_price": 24.00,
            "selling_price": 30.00,
            "current_stock": 7,  # LOW STOCK
            "reorder_point": 10,
            "target_stock_level": 28,
            "safety_stock": 6,
            "daily_velocity_mean": 5,
        },
        {
            "sku": "PROD-RUSK-200",
            "name": "Britannia Toastea Premium Milk Rusk 200g",
            "description": "Crispy cardamom milk toast rusks for morning and evening tea.",
            "category": "Daily Dairy & Bakery",
            "supplier": "Local Dairy & Bakery Morning Route",
            "unit": "pack",
            "cost_price": 32.00,
            "selling_price": 40.00,
            "current_stock": 20,
            "reorder_point": 10,
            "target_stock_level": 36,
            "safety_stock": 6,
            "daily_velocity_mean": 3.5,
        },

        # Student Stationery (+4)
        {
            "sku": "PROD-HIGHLIGHTER-4",
            "name": "Faber-Castell Textliner Fluorescent Marker 4-Set",
            "description": "Assorted neon chisel-tip highlighters for textbook revision. Slow turnover.",
            "category": "Student Stationery",
            "supplier": "Campus Stationery & Essentials Depot",
            "unit": "set",
            "cost_price": 82.00,
            "selling_price": 105.00,
            "current_stock": 24,  # OVERSTOCK / SLOW MOVER
            "reorder_point": 6,
            "target_stock_level": 20,
            "safety_stock": 4,
            "daily_velocity_mean": 0.5,
        },
        {
            "sku": "PROD-CORRECTION-7",
            "name": "Camlin Correction Pen White Fluid 7ml",
            "description": "Metal-tip quick-dry white correction pen for assignments and forms.",
            "category": "Student Stationery",
            "supplier": "Campus Stationery & Essentials Depot",
            "unit": "pcs",
            "cost_price": 22.00,
            "selling_price": 30.00,
            "current_stock": 21,
            "reorder_point": 10,
            "target_stock_level": 35,
            "safety_stock": 6,
            "daily_velocity_mean": 2,
        },
        {
            "sku": "PROD-STICKYNOTE-3X3",
            "name": "Oddy Self-Stick Pastel Sticky Notes 3x3 Pad",
            "description": "100-sheet repositionable sticky note pad for exam bookmarks and reminders.",
            "category": "Student Stationery",
            "supplier": "Campus Stationery & Essentials Depot",
            "unit": "pad",
            "cost_price": 26.00,
            "selling_price": 35.00,
            "current_stock": 15,
            "reorder_point": 8,
            "target_stock_level": 30,
            "safety_stock": 5,
            "daily_velocity_mean": 2.5,
        },
        {
            "sku": "PROD-GEOMETRY-BOX",
            "name": "Camlin Scholar Mathematical Geometry Box",
            "description": "Complete metal compass, divider, protractor & ruler kit. Seasonal slow mover.",
            "category": "Student Stationery",
            "supplier": "Campus Stationery & Essentials Depot",
            "unit": "box",
            "cost_price": 95.00,
            "selling_price": 125.00,
            "current_stock": 18,  # SLOW MOVER
            "reorder_point": 5,
            "target_stock_level": 15,
            "safety_stock": 3,
            "daily_velocity_mean": 0.4,
        },

        # Kitchen Staples & Groceries (+6)
        {
            "sku": "PROD-BASMATI-1KG",
            "name": "India Gate Everyday Basmati Rice 1kg",
            "description": "Aged slender-grain aromatic basmati rice pack for daily meals & pulao.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "kg",
            "cost_price": 96.00,
            "selling_price": 115.00,
            "current_stock": 14,
            "reorder_point": 8,
            "target_stock_level": 28,
            "safety_stock": 5,
            "daily_velocity_mean": 3,
        },
        {
            "sku": "PROD-POHA-500",
            "name": "Tata Sampann High-Fibre Thick Poha 500g",
            "description": "Clean flattened rice flakes for quick 10-minute morning kanda poha.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 38.00,
            "selling_price": 46.00,
            "current_stock": 20,
            "reorder_point": 10,
            "target_stock_level": 35,
            "safety_stock": 6,
            "daily_velocity_mean": 4,
        },
        {
            "sku": "PROD-SOOJI-500",
            "name": "Fortune Chakki Fresh Rava Sooji 500g",
            "description": "Coarse wheat semolina pack for upma, halwa, and evening snacks.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 29.00,
            "selling_price": 36.00,
            "current_stock": 17,
            "reorder_point": 8,
            "target_stock_level": 30,
            "safety_stock": 5,
            "daily_velocity_mean": 2.5,
        },
        {
            "sku": "PROD-HALDI-100",
            "name": "Everest Turmeric Haldi Powder 100g",
            "description": "Pure golden turmeric spice pouch with natural curcumin aroma.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 34.00,
            "selling_price": 42.00,
            "current_stock": 23,
            "reorder_point": 10,
            "target_stock_level": 40,
            "safety_stock": 6,
            "daily_velocity_mean": 3,
        },
        {
            "sku": "PROD-GARAMMASALA-50",
            "name": "MDH Garam Masala Blend Spice Box 50g",
            "description": "Aromatic whole-spice blend carton essential for curries and dals.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "box",
            "cost_price": 42.00,
            "selling_price": 52.00,
            "current_stock": 16,
            "reorder_point": 8,
            "target_stock_level": 30,
            "safety_stock": 5,
            "daily_velocity_mean": 2,
        },
        {
            "sku": "PROD-KETCHUP-500",
            "name": "Kissan Fresh Tomato Ketchup Standy Pouch 500g",
            "description": "Spout pouch tomato ketchup paired with Maggi, sandwiches, and samosas.",
            "category": "Kitchen Staples & Groceries",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pouch",
            "cost_price": 82.00,
            "selling_price": 99.00,
            "current_stock": 4,  # LOW STOCK
            "reorder_point": 8,
            "target_stock_level": 24,
            "safety_stock": 5,
            "daily_velocity_mean": 3,
        },

        # Personal Care & Hygiene (+4)
        {
            "sku": "PROD-DETTOL-75",
            "name": "Dettol Original Germ Protection Soap 75g",
            "description": "Pine-scented antibacterial bathing bar trusted by hostelers and families.",
            "category": "Personal Care & Hygiene",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "bar",
            "cost_price": 31.00,
            "selling_price": 38.00,
            "current_stock": 28,
            "reorder_point": 12,
            "target_stock_level": 50,
            "safety_stock": 8,
            "daily_velocity_mean": 4,
        },
        {
            "sku": "PROD-HANDWASH-200",
            "name": "Lifebuoy Total 10 Liquid Handwash Pouch 175ml",
            "description": "Value refill pouch for kitchen and washroom soap dispensers.",
            "category": "Personal Care & Hygiene",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pouch",
            "cost_price": 40.00,
            "selling_price": 49.00,
            "current_stock": 15,
            "reorder_point": 8,
            "target_stock_level": 30,
            "safety_stock": 5,
            "daily_velocity_mean": 2.5,
        },
        {
            "sku": "PROD-HEADSHLD-180",
            "name": "Head & Shoulders Cool Menthol Shampoo 180ml",
            "description": "Anti-dandruff cooling menthol shampoo bottle.",
            "category": "Personal Care & Hygiene",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "bottle",
            "cost_price": 152.00,
            "selling_price": 185.00,
            "current_stock": 8,
            "reorder_point": 6,
            "target_stock_level": 20,
            "safety_stock": 4,
            "daily_velocity_mean": 1.5,
        },
        {
            "sku": "PROD-SURFEXCEL-500",
            "name": "Surf Excel Easy Wash Detergent Powder 500g",
            "description": "Stain-removal washing powder pack for weekend hostel laundry.",
            "category": "Personal Care & Hygiene",
            "supplier": "Metro Mandi Super-Wholesale",
            "unit": "pack",
            "cost_price": 58.00,
            "selling_price": 70.00,
            "current_stock": 21,
            "reorder_point": 10,
            "target_stock_level": 35,
            "safety_stock": 6,
            "daily_velocity_mean": 3,
        },
    ]

    products_map: Dict[str, Dict[str, Any]] = {}
    for p_def in product_catalogs:
        cat_id = categories_map[p_def["category"]]
        sup_id = suppliers_map[p_def["supplier"]]
        p_doc = {
            "sku": p_def["sku"],
            "name": p_def["name"],
            "description": p_def["description"],
            "category_id": cat_id,
            "supplier_id": sup_id,
            "unit": p_def["unit"],
            "cost_price": p_def["cost_price"],
            "selling_price": p_def["selling_price"],
            "current_stock": p_def["current_stock"],
            "reorder_point": p_def["reorder_point"],
            "target_stock_level": p_def["target_stock_level"],
            "safety_stock": p_def["safety_stock"],
            "image_url": PRODUCT_IMAGE_MAP.get(p_def["sku"]),
            "is_active": True,
            "created_at": now - timedelta(days=60),
            "updated_at": now,
        }
        res = await db.products.insert_one(p_doc)
        p_doc["_id"] = res.inserted_id
        p_doc["daily_velocity_mean"] = p_def["daily_velocity_mean"]
        products_map[p_def["sku"]] = p_doc

    # 6. Generate 35 Days of Realistic Daily Sales Transactions
    random.seed(42)
    sales_docs = []
    stock_movements = []

    # Common customer basket profiles
    basket_archetypes = [
        # Student afternoon snack
        ["PROD-MAGGI-70", "PROD-STING-250"],
        ["PROD-YIPPEE-65", "PROD-FROOTI-160"],
        ["PROD-LAYS-MAGIC", "PROD-THUMSUP-300"],
        ["PROD-KURKURE-45", "PROD-STING-250"],
        ["PROD-BHUJIA-200", "PROD-SPRITE-300"],
        ["PROD-POPCORN-90", "PROD-MAAZA-600"],
        # Study late night & counter impulse
        ["PROD-MAGGI-70", "PROD-NESCAFE-25", "PROD-PARLEG-100"],
        ["PROD-OREO-120", "PROD-MILK-500"],
        ["PROD-GOODDAY-75", "PROD-TAJTEA-100"],
        ["PROD-DARKFANTASY-75", "PROD-LASSI-200"],
        ["PROD-KITKAT-38", "PROD-DAIRYMILK-50"],
        # Morning breakfast & hostel essentials
        ["PROD-MILK-500", "PROD-BREAD-400", "PROD-EGGS-6"],
        ["PROD-BREAD-400", "PROD-BUTTER-100", "PROD-CHEESE-100"],
        ["PROD-PAV-250", "PROD-BUTTER-100"],
        ["PROD-RUSK-200", "PROD-MILK-500", "PROD-CURD-200"],
        ["PROD-MILK-500", "PROD-PARLEG-100"],
        # Student stationery quick buy
        ["PROD-NOTEBOOK-160", "PROD-PEN-REYNOLDS"],
        ["PROD-PEN-REYNOLDS", "PROD-FEVIKWIK-1G"],
        ["PROD-CORRECTION-7", "PROD-STICKYNOTE-3X3"],
        # Family cooking / bachelor kitchen
        ["PROD-ATTA-5KG", "PROD-OIL-1L", "PROD-SALT-1KG"],
        ["PROD-TOORDAL-1KG", "PROD-SUGAR-1KG"],
        ["PROD-BASMATI-1KG", "PROD-PANEER-200"],
        ["PROD-POHA-500", "PROD-SOOJI-500"],
        ["PROD-HALDI-100", "PROD-GARAMMASALA-50"],
        ["PROD-MAGGI-70", "PROD-KETCHUP-500"],
        # Personal hygiene & laundry
        ["PROD-DOVE-75", "PROD-COLGATE-100"],
        ["PROD-DETTOL-75", "PROD-HANDWASH-200"],
        ["PROD-HEADSHLD-180", "PROD-SURFEXCEL-500"],
    ]

    total_sales_value = 0.0
    total_units_sold = 0

    for day_offset in range(35, 0, -1):
        day_date = now - timedelta(days=day_offset)
        # Weekends have 25% higher volume from hostel students and families
        is_weekend = day_date.weekday() in [5, 6]
        orders_today = random.randint(8, 12) if is_weekend else random.randint(6, 10)

        for _ in range(orders_today):
            basket = random.choice(basket_archetypes)
            # Add occasional random second snack
            if random.random() > 0.6:
                basket = list(set(basket + [random.choice(["PROD-MAGGI-70", "PROD-STING-250", "PROD-PARLEG-100", "PROD-FROOTI-160", "PROD-GOODDAY-75"])]))

            sale_items = []
            sale_total = 0.0

            for sku in basket:
                prod = products_map[sku]
                # Quantity varies by item
                if sku in ["PROD-MAGGI-70", "PROD-STING-250", "PROD-PARLEG-100", "PROD-FROOTI-160", "PROD-GOODDAY-75"]:
                    qty = random.randint(1, 4)
                elif sku in ["PROD-PEN-REYNOLDS", "PROD-EGGS-6", "PROD-MAAZA-600", "PROD-LASSI-200"]:
                    qty = random.randint(1, 2)
                else:
                    qty = 1

                line_total = round(qty * prod["selling_price"], 2)
                sale_items.append({
                    "product_id": str(prod["_id"]),
                    "product_sku": prod.get("sku"),
                    "product_name": prod.get("name"),
                    "quantity": qty,
                    "unit_price": prod["selling_price"],
                    "total_price": line_total,
                })
                sale_total += line_total
                total_units_sold += qty

            # Stagger transaction hour: 8:00 to 22:00
            hour = random.choice([8, 9, 11, 13, 16, 17, 18, 19, 20, 21])
            minute = random.randint(0, 59)
            tx_time = day_date.replace(hour=hour, minute=minute, second=random.randint(0, 59))

            sale_doc = {
                "items": sale_items,
                "total_amount": round(sale_total, 2),
                "sale_date": tx_time,
                "notes": "Counter pos cash sale",
                "product_id": sale_items[0]["product_id"],
                "quantity": sale_items[0]["quantity"],
                "unit_price": sale_items[0]["unit_price"],
                "total_price": sale_items[0]["total_price"],
                "created_at": tx_time,
                "updated_at": tx_time,
            }
            sales_docs.append(sale_doc)
            total_sales_value += sale_total

    if sales_docs:
        await db.sales.insert_many(sales_docs)

    # 7. Generate Initial Restock Recommendations based on current stock
    # For critical products like Sting, Cadbury Dairy Milk, Thums Up, and Eggs
    recommendations_docs = []
    
    # 1. Sting Energy Drink
    sting = products_map["PROD-STING-250"]
    recommendations_docs.append({
        "product_id": sting["_id"],
        "product_name": sting["name"],
        "product_sku": sting["sku"],
        "category_id": sting["category_id"],
        "category_name": "Cold Beverages & Energy Drinks",
        "supplier_id": sting["supplier_id"],
        "supplier_name": "Balaji Snacks & Cold Beverages Agency",
        "current_stock": sting["current_stock"],
        "incoming_stock": 0,
        "forecast_demand": 48.0,
        "lead_time_days": 2,
        "safety_stock": sting["safety_stock"],
        "reorder_level": sting.get("reorder_point", 15),
        "suggested_order_quantity": 62,
        "unit_cost": sting["cost_price"],
        "estimated_cost": round(62 * sting["cost_price"], 2),
        "urgency": "critical",
        "reason": "Sting demand is running high during exam season; current stock of 4 is below safety stock.",
        "risk_factors": ["High demand velocity", "Stock below reorder threshold"],
        "status": "pending",
        "formula_breakdown": {
            "forecast_demand": 48.0,
            "safety_stock": 18,
            "gross_target": 66.0,
            "current_stock": 4,
            "incoming_stock": 0,
            "total_available": 4,
            "net_shortfall": 62.0,
            "recommended_order": 62,
            "formula_text": "[Forecast Demand (48.0u) + Safety Stock (18u)] - [Current Stock (4u) + Incoming Stock (0u)] = Recommended: 62u",
        },
        "created_at": now,
        "updated_at": now,
    })

    # 2. Cadbury Dairy Milk (Out of stock)
    dm = products_map["PROD-DAIRYMILK-50"]
    recommendations_docs.append({
        "product_id": dm["_id"],
        "product_name": dm["name"],
        "product_sku": dm["sku"],
        "category_id": dm["category_id"],
        "category_name": "Instant Foods, Snacks & Confectionery",
        "supplier_id": dm["supplier_id"],
        "supplier_name": "Balaji Snacks & Cold Beverages Agency",
        "current_stock": 0,
        "incoming_stock": 0,
        "forecast_demand": 21.0,
        "lead_time_days": 2,
        "safety_stock": dm["safety_stock"],
        "reorder_level": dm.get("reorder_point", 10),
        "suggested_order_quantity": 35,
        "unit_cost": dm["cost_price"],
        "estimated_cost": round(35 * dm["cost_price"], 2),
        "urgency": "critical",
        "reason": "Zero inventory on hand for popular chocolate bar; restock urgently required.",
        "risk_factors": ["Zero physical stock", "No open purchase orders"],
        "status": "pending",
        "formula_breakdown": {
            "forecast_demand": 21.0,
            "safety_stock": 10,
            "gross_target": 31.0,
            "current_stock": 0,
            "incoming_stock": 0,
            "total_available": 0,
            "net_shortfall": 31.0,
            "recommended_order": 35,
            "formula_text": "[Forecast Demand (21.0u) + Safety Stock (10u)] - [Current Stock (0u) + Incoming Stock (0u)] = Recommended: 35u",
        },
        "created_at": now,
        "updated_at": now,
    })

    # 3. Thums Up Cans
    tu = products_map["PROD-THUMSUP-300"]
    recommendations_docs.append({
        "product_id": tu["_id"],
        "product_name": tu["name"],
        "product_sku": tu["sku"],
        "category_id": tu["category_id"],
        "category_name": "Cold Beverages & Energy Drinks",
        "supplier_id": tu["supplier_id"],
        "supplier_name": "Balaji Snacks & Cold Beverages Agency",
        "current_stock": tu["current_stock"],
        "incoming_stock": 0,
        "forecast_demand": 24.0,
        "lead_time_days": 2,
        "safety_stock": tu["safety_stock"],
        "reorder_level": tu.get("reorder_point", 10),
        "suggested_order_quantity": 30,
        "unit_cost": tu["cost_price"],
        "estimated_cost": round(30 * tu["cost_price"], 2),
        "urgency": "high",
        "reason": "Current stock of 3 is below safety buffer; daily sales require replenishment.",
        "risk_factors": ["Stock depleted to 3 units"],
        "status": "pending",
        "formula_breakdown": {
            "forecast_demand": 24.0,
            "safety_stock": 10,
            "gross_target": 34.0,
            "current_stock": 3,
            "incoming_stock": 0,
            "total_available": 3,
            "net_shortfall": 31.0,
            "recommended_order": 30,
            "formula_text": "[Forecast Demand (24.0u) + Safety Stock (10u)] - [Current Stock (3u) + Incoming Stock (0u)] = Recommended: 30u",
        },
        "created_at": now,
        "updated_at": now,
    })

    # 4. Fresh Eggs 6-pack
    eggs = products_map["PROD-EGGS-6"]
    recommendations_docs.append({
        "product_id": eggs["_id"],
        "product_name": eggs["name"],
        "product_sku": eggs["sku"],
        "category_id": eggs["category_id"],
        "category_name": "Daily Dairy & Bakery",
        "supplier_id": eggs["supplier_id"],
        "supplier_name": "Local Dairy & Bakery Morning Route",
        "current_stock": eggs["current_stock"],
        "incoming_stock": 0,
        "forecast_demand": 25.0,
        "lead_time_days": 1,
        "safety_stock": eggs["safety_stock"],
        "reorder_level": eggs.get("reorder_point", 8),
        "suggested_order_quantity": 25,
        "unit_cost": eggs["cost_price"],
        "estimated_cost": round(25 * eggs["cost_price"], 2),
        "urgency": "high",
        "reason": "Daily breakfast item with fast turnaround; restock 25 units for 1-day lead time.",
        "risk_factors": ["Perishable grocery demand", "High morning turnover"],
        "status": "pending",
        "formula_breakdown": {
            "forecast_demand": 25.0,
            "safety_stock": 6,
            "gross_target": 31.0,
            "current_stock": 5,
            "incoming_stock": 0,
            "total_available": 5,
            "net_shortfall": 26.0,
            "recommended_order": 25,
            "formula_text": "[Forecast Demand (25.0u) + Safety Stock (6u)] - [Current Stock (5u) + Incoming Stock (0u)] = Recommended: 25u",
        },
        "created_at": now,
        "updated_at": now,
    })

    if recommendations_docs:
        await db.recommendations.insert_many(recommendations_docs)

    # 8. Re-index MongoDB collections
    await init_database_indexes(db)

    logger.info(
        "Successfully seeded Siddu Kirana Store: %d products, %d categories, %d suppliers, %d sales (₹%.2f), %d recommendations.",
        len(product_catalogs),
        len(category_defs),
        len(supplier_defs),
        len(sales_docs),
        total_sales_value,
        len(recommendations_docs),
    )

    return {
        "status": "success",
        "message": f"Successfully seeded Siddu Kirana Store for students & neighborhood shoppers!",
        "demo_user": {
            "email": DEMO_USER_EMAIL,
            "password": DEMO_PASSWORD_PLAIN,
            "name": DEMO_USER_NAME,
        },
        "stats": {
            "categories_count": len(category_defs),
            "suppliers_count": len(supplier_defs),
            "products_count": len(product_catalogs),
            "sales_count": len(sales_docs),
            "total_sales_revenue": round(total_sales_value, 2),
            "total_units_sold": total_units_sold,
            "recommendations_count": len(recommendations_docs),
        },
    }
