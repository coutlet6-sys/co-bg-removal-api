# CO Background Removal API

Minimal local API for Canadian Outlet homepage product cutouts.

## Run

```bash
npm run dev
```

## Health

```bash
curl http://127.0.0.1:5055/health
```

## Auth Check

```bash
curl -i -X POST http://127.0.0.1:5055/api/remove-background \
  -H "Content-Type: application/json" \
  -d '{}'
```

## WebP Cutout

```bash
curl -X POST http://127.0.0.1:5055/api/remove-background \
  -H "Authorization: Bearer change-this-local-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 103987,
    "image_url": "https://canadianoutlet.com/wp-content/uploads/2025/09/51tTBt-CBL._AC_.webp",
    "output_format": "webp"
  }' \
  --output /tmp/test-cutout.webp \
  --write-out "HTTP %{http_code} %{content_type}\n"
```

```bash
file /tmp/test-cutout.webp
```

## PNG Cutout

```bash
curl -X POST http://127.0.0.1:5055/api/remove-background \
  -H "Authorization: Bearer change-this-local-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 103987,
    "image_url": "https://canadianoutlet.com/wp-content/uploads/2025/09/51tTBt-CBL._AC_.webp",
    "output_format": "png"
  }' \
  --output /tmp/test-cutout.png \
  --write-out "HTTP %{http_code} %{content_type}\n"
```

```bash
file /tmp/test-cutout.png
```

## AVIF Cutout

```bash
curl -X POST http://127.0.0.1:5055/api/remove-background \
  -H "Authorization: Bearer change-this-local-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 103987,
    "image_url": "https://canadianoutlet.com/wp-content/uploads/2025/09/51tTBt-CBL._AC_.webp",
    "output_format": "avif"
  }' \
  --output /tmp/test-cutout.avif \
  --write-out "HTTP %{http_code} %{content_type}\n"
```

```bash
file /tmp/test-cutout.avif
```
