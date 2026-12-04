const category = new URLSearchParams(location.search).get('category') === 'chargers' ? 'chargers' : 'cables';
const isCable = category === 'cables';
const rows = accessoryCatalog[category];
const title = isCable ? '自营数据线' : '自营充电器';
const search = document.getElementById('search');
const connector = document.getElementById('connector');
const results = document.getElementById('products');
const count = document.getElementById('count');
const empty = document.getElementById('empty');

document.title = `${title}｜图拉斯产品矩阵`;
document.getElementById('heading').textContent = title;
document.getElementById('help').textContent = isCable
  ? '选线时分别看两端接口、功率、传输和视频规格。页面所列为已整理的店铺 SKU，颜色、线长和地区库存以京东选中规格为准。'
  : '单口最高功率与多口同时功率按各自标示读取。页面所列为已整理的店铺 SKU，协议、套装及地区库存以京东选中规格与实物铭牌为准。';

const connectorChoices = isCable ? ['USB-C', 'Lightning', 'USB-A', '多头', 'Apple Watch'] : ['USB-C', 'USB-A', '多口', 'Apple Watch'];
for (const choice of connectorChoices) {
  if (rows.some(row => row.tags.includes(choice))) connector.add(new Option(choice, choice));
}

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function card(row, matchingVariants) {
  const article = element('article');
  const product = element('div', '', 'product');
  if (row.image) {
    const image = element('img');
    image.alt = '';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => { image.hidden = true; }, { once: true });
    image.src = row.image;
    product.append(image);
  }
  const info = element('div');
  info.append(element('h2', row.name), element('span', row.connection, 'connection'), element('strong', row.power, 'power'));
  product.append(info);
  article.append(product, element('p', row.details, 'detail'));
  if (row.note) article.append(element('p', row.note, 'note'));

  const details = element('details');
  details.open = matchingVariants.length === 1;
  const summary = element('summary', `京东规格 · ${matchingVariants.length} 条 SKU`);
  const list = element('ul');
  for (const variant of matchingVariants) {
    const item = element('li');
    const link = element('a', variant.label);
    link.href = `https://item.jd.com/${variant.sku}.html`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    item.append(link, element('span', variant.sku, 'sku'));
    const spec = variant.spec;
    if (spec) {
      const cert = !isCable && !spec.certificateConflict && certificationCatalog.find(record => record.category === 'charger' && record.model === spec.model);
      const parts = isCable
        ? [spec.kind, spec.material, spec.interface, spec.current, spec.chargerIncluded === false && '选项不含充电头', spec.detailStatus]
        : [spec.model && `认证型号 ${spec.model}`, spec.input && `商品输入栏 ${spec.input}`, spec.output && `商品输出栏 ${spec.output}`, spec.protocol && `商品协议栏 ${spec.protocol}`, spec.certificateConflict ? '商品名与型号待核' : cert?.number ? `整机 CCC ${cert.number}` : '整机 CCC 编号待核', spec.detailStatus];
      item.append(element('span', parts.filter(Boolean).join(' · '), 'variant-spec'));
    }
    list.append(item);
  }
  details.append(summary, list);
  article.append(details);
  return article;
}

function render() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const selectedConnector = connector.value;
  let skuCount = 0;
  const cards = [];
  for (const row of rows) {
    if (selectedConnector && !row.tags.includes(selectedConnector)) continue;
    const lengthTerm = /^\d+(?:\.\d+)?(?:cm|m|米)$/;
    const generalTags = row.tags.filter(tag => !lengthTerm.test(tag.toLowerCase()));
    const common = [row.name, row.connection, row.power, ...generalTags].join(' ').toLowerCase();
    const matchingVariants = row.variants.filter(variant => {
      const searchable = `${common} ${variant.label} ${variant.sku} ${variant.spec?.model || ''}`.toLowerCase();
      const lengths = (variant.label.toLowerCase().match(/\d+(?:\.\d+)?\s*(?:cm|m|米)/g) || [])
        .map(length => length.replace(/\s/g, '').replace('米', 'm'));
      return terms.every(term => lengthTerm.test(term)
        ? lengths.includes(term.replace('米', 'm'))
        : searchable.includes(term));
    });
    if (!matchingVariants.length) continue;
    skuCount += matchingVariants.length;
    cards.push(card(row, matchingVariants));
  }
  results.replaceChildren(...cards);
  empty.hidden = cards.length > 0;
  count.textContent = `${cards.length} 个商品版本 · ${skuCount} 条 SKU`;
}

search.addEventListener('input', render);
connector.addEventListener('change', render);
render();
