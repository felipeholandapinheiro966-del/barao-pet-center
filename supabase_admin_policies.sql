
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active products" ON public.products;

CREATE POLICY "Public can read active products"
ON public.products
FOR SELECT
TO anon, authenticated
USING (
  active = true
  OR lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nfepetbarao@gmail.com')
);

DROP POLICY IF EXISTS "Admin can manage products" ON public.products;

CREATE POLICY "Admin can manage products"
ON public.products
FOR ALL
TO authenticated
USING (
  lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nfepetbarao@gmail.com')
)
WITH CHECK (
  lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nfepetbarao@gmail.com')
);

DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;

CREATE POLICY "Public can view product images"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admin can upload product images" ON storage.objects;

CREATE POLICY "Admin can upload product images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nfepetbarao@gmail.com')
);

DROP POLICY IF EXISTS "Admin can update product images" ON storage.objects;

CREATE POLICY "Admin can update product images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nfepetbarao@gmail.com')
)
WITH CHECK (
  bucket_id = 'product-images'
  AND lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nfepetbarao@gmail.com')
);

DROP POLICY IF EXISTS "Admin can delete product images" ON storage.objects;

CREATE POLICY "Admin can delete product images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nfepetbarao@gmail.com')
);
