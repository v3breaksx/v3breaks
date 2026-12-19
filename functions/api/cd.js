// One signed CD edition. No carts, reservations or customer data on this server.
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const maxCopies = 10;
function reply(body) {
  return Response.json(body, {headers:{
    'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'X-Robots-Tag':'noindex'
  }});
}
// Accept a copied product URL, including a language/currency prefix.
// Only the slug is used. Never fetch the URL supplied in the setting.
function productSlug(env) {
  const link = (env.FOURTHWALL_PRODUCT_URL || '').trim();
  if (!link) return (env.FOURTHWALL_SLUG || '').trim();
  try {
    const url = new URL(link);
    if (url.origin !== 'https://v3breaks-shop.fourthwall.com' || url.username || url.password) return '';
    const match = url.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2,3})?\/)?products\/([a-z0-9_-]+)\/?$/i);
    return match ? match[1] : '';
  } catch { return ''; }
}
export async function onRequestGet({env}) {
  const currency = 'EUR';
  const check = env.CD_SALES === 'check';
  if (!check && env.CD_SALES !== 'open') return reply({state:'closed'});
  const fail = reason => reply(check ? {state:'closed',check:reason} : {state:'unavailable'});
  const slug = productSlug(env);
  const token = (env.FOURTHWALL_TOKEN || '').trim();
  const pinned = (env.FOURTHWALL_VARIANT || '').trim();
  if (slug !== 'sentiment-dirrealite-signed-serial-cd') return fail('check final CD link');
  if (!token.startsWith('ptkn_')) return fail('check Storefront token');
  const url = new URL('https://storefront-api.fourthwall.com/v1/products/' + slug);
  url.searchParams.set('storefront_token', token);
  url.searchParams.set('currency', currency);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url.href, {redirect:'error',cache:'no-store',signal:controller.signal});
    if (response.status === 401 || response.status === 403) return fail('verify Storefront token and shop access');
    if (response.status === 404) return fail('check product link and visibility');
    if (response.status === 429) return fail('retry later');
    if (!response.ok) return fail('Fourthwall did not respond');
    const product = await response.json();
    if (product?.slug !== slug || (product.type && product.type !== 'PRODUCT')) return fail('check final CD link');
    if (product.access?.type !== 'PUBLIC') return fail('connected - product is not public');
    if (product.state?.type === 'SOLD_OUT') return check ? fail('connected - sold out') : reply({state:'sold-out'});
    if (product.state?.type !== 'AVAILABLE' || !Array.isArray(product.variants)) return fail('check product state');
    const matches = product.variants.filter(v => !pinned || v?.id === pinned);
    if (matches.length !== 1 || !uuid.test(matches[0]?.id)) return fail('select one CD variant');
    const {id, stock, unitPrice} = matches[0];
    if (stock?.type !== 'LIMITED' || !Number.isInteger(stock.inStock) || stock.inStock > maxCopies)
      return fail('set limited stock up to 10');
    if (stock.inStock <= 0) return check ? fail('connected - sold out') : reply({state:'sold-out'});
    if (unitPrice?.currency !== currency || !Number.isFinite(unitPrice.value) || unitPrice.value <= 0)
      return fail('check currency and price');
    if (check) return reply({state:'closed',check:'ready'});
    return reply({state:'available',variant:id,price:unitPrice.value,currency:unitPrice.currency});
  } catch {
    return fail('Fourthwall did not respond');
  } finally { clearTimeout(timer); }
}
