-- TRIVENA Business Management Platform — Initial Schema Migration
-- Author: Google Antigravity Architecture Team
-- Date: 2026-11-17

-- 1. Create Profiles Table (linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    role TEXT DEFAULT 'admin',
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. Master Defaults Table
CREATE TABLE IF NOT EXISTS public.master_defaults (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    brand_code TEXT DEFAULT 'TR',
    code_prefix TEXT DEFAULT 'TRIS',
    default_margin NUMERIC(8,2) DEFAULT 95.00,
    default_expenses NUMERIC(10,2) DEFAULT 260.00,
    default_discount NUMERIC(5,2) DEFAULT 10.00,
    low_stock_alert INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_user_defaults UNIQUE(user_id)
);

-- 3. Master Patterns Table
CREATE TABLE IF NOT EXISTS public.master_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_user_pattern UNIQUE(user_id, name)
);

-- 4. Master Colors Table
CREATE TABLE IF NOT EXISTS public.master_colors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_user_color UNIQUE(user_id, name)
);

-- 5. Master Product Types Table
CREATE TABLE IF NOT EXISTS public.master_product_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_user_product_type UNIQUE(user_id, name)
);

-- 6. Master Vendors Table
CREATE TABLE IF NOT EXISTS public.master_vendors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    contact_number TEXT,
    address TEXT,
    city TEXT,
    gst_number TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_user_vendor UNIQUE(user_id, name)
);

-- 7. Products (Purchases) Table
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    sku TEXT,
    code TEXT NOT NULL,
    product TEXT DEFAULT 'Saree',
    product_type TEXT,
    pattern TEXT,
    color TEXT,
    vendor TEXT,
    city TEXT,
    purchase_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    expense_snapshot NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    expense_breakdown JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_user_product_code UNIQUE(user_id, code)
);

-- 8. Selling Records Table (one saree code can only be sold once)
CREATE TABLE IF NOT EXISTS public.selling_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    code TEXT NOT NULL,
    product_type TEXT,
    pattern TEXT,
    color TEXT,
    vendor TEXT,
    purchase_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    purchase_expenses NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    margin_percent NUMERIC(8,2) NOT NULL DEFAULT 95.00,
    extra_expenses NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    calculated_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    tag_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    selling_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(12,2) DEFAULT 0.00,
    discount_percent NUMERIC(5,2) DEFAULT 0.00,
    profit NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    sale_date DATE NOT NULL DEFAULT CURRENT_DATE,
    customer_name TEXT,
    customer_phone TEXT,
    payment_method TEXT DEFAULT 'Cash',
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT unique_user_selling_code UNIQUE(user_id, code)
);

-- 9. Expense Records Table
CREATE TABLE IF NOT EXISTS public.expense_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    vendor TEXT NOT NULL,
    description TEXT NOT NULL,
    quantity NUMERIC(10,2) NOT NULL DEFAULT 1.00,
    per_qty_cost NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    discount_percent NUMERIC(5,2) DEFAULT 0.00,
    gst_percent NUMERIC(5,2) DEFAULT 0.00,
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(12,2) DEFAULT 0.00,
    gst_amount NUMERIC(12,2) DEFAULT 0.00,
    total_expense NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    paid_by TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 10. Invoices Table
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invoice_number TEXT,
    invoice_date DATE DEFAULT CURRENT_DATE,
    vendor TEXT NOT NULL,
    description TEXT,
    hsn_number TEXT,
    buying_quantity NUMERIC(10,2) DEFAULT 1.00,
    per_qty_cost NUMERIC(12,2) DEFAULT 0.00,
    discount_percent NUMERIC(5,2) DEFAULT 0.00,
    gst_percent NUMERIC(5,2) DEFAULT 0.00,
    delivery_charges NUMERIC(10,2) DEFAULT 0.00,
    total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    payment_status TEXT DEFAULT 'Unpaid',
    paid_by TEXT,
    attachment_url TEXT,
    attachment_type TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_defaults ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_product_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.selling_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies for Profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Create generic CRUD policies for tenant tables based on auth.uid() = user_id
DO $$
DECLARE
    t text;
BEGIN
    FOR t IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_name IN ('master_defaults', 'master_patterns', 'master_colors', 'master_product_types', 'master_vendors', 'products', 'selling_records', 'expense_records', 'invoices')
    LOOP
        EXECUTE format('CREATE POLICY "%s_select_policy" ON public.%I FOR SELECT USING (auth.uid() = user_id);', t, t);
        EXECUTE format('CREATE POLICY "%s_insert_policy" ON public.%I FOR INSERT WITH CHECK (auth.uid() = user_id);', t, t);
        EXECUTE format('CREATE POLICY "%s_update_policy" ON public.%I FOR UPDATE USING (auth.uid() = user_id);', t, t);
        EXECUTE format('CREATE POLICY "%s_delete_policy" ON public.%I FOR DELETE USING (auth.uid() = user_id);', t, t);
    END LOOP;
END;
$$;

-- Trigger to handle user signup: create profile and master_defaults automatically
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name', 'admin');

    INSERT INTO public.master_defaults (user_id, brand_code, code_prefix, default_margin, default_expenses, default_discount, low_stock_alert)
    VALUES (NEW.id, 'TR', 'TRIS', 95.00, 260.00, 10.00, 0);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Indexes for lightning fast queries
CREATE INDEX IF NOT EXISTS idx_products_user_code ON public.products(user_id, code);
CREATE INDEX IF NOT EXISTS idx_products_vendor ON public.products(user_id, vendor);
CREATE INDEX IF NOT EXISTS idx_products_type ON public.products(user_id, product_type);
CREATE INDEX IF NOT EXISTS idx_selling_user_code ON public.selling_records(user_id, code);
CREATE INDEX IF NOT EXISTS idx_selling_date ON public.selling_records(user_id, sale_date);
CREATE INDEX IF NOT EXISTS idx_expense_date ON public.expense_records(user_id, expense_date);
CREATE INDEX IF NOT EXISTS idx_invoices_date ON public.invoices(user_id, invoice_date);
