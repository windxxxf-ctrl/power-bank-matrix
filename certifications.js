const search = document.getElementById('search');
const category = document.getElementById('category');
const status = document.getElementById('status');
const body = document.getElementById('records');
const counter = document.getElementById('counter');

function textElement(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function externalLink(url, label) {
  const link = textElement('a', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function appendCertificate(cell, entry) {
  cell.append(textElement('p', entry.number, 'cert-number'));
  const evidence = [
    entry.evidence,
    entry.status,
    entry.issued && `发证 ${entry.issued}`,
    entry.expires && `证面至 ${entry.expires}`,
    entry.standard,
  ].filter(Boolean);
  cell.append(textElement('p', evidence.join(' · '), 'evidence'));
  if (entry.publicSource) cell.append(externalLink(entry.publicSource, '查看证据出处'));
}

function tableRow(entry) {
  const row = document.createElement('tr');
  const name = textElement('td', entry.name);
  const cert = document.createElement('td');
  if (entry.number) {
    appendCertificate(cert, entry);
    for (const related of entry.relatedCertificates ?? []) appendCertificate(cert, related);
  } else {
    cert.append(textElement('p', '整机证书编号待核'));
  }
  const variantsCell = document.createElement('td');
  const details = document.createElement('details');
  details.open = entry.variants.length === 1;
  details.append(textElement('summary', `${entry.variants.length} 条 SKU`));
  const list = document.createElement('ul');
  for (const item of entry.variants) {
    const li = document.createElement('li');
    li.append(externalLink(`https://item.jd.com/${item.sku}.html`, item.sku));
    if (item.verifyVariant) li.append(textElement('span', ' · 商品名与型号待核', 'note'));
    list.append(li);
  }
  details.append(list);
  variantsCell.append(entry.variants.length ? details : textElement('span', '自营 SKU 待核', 'note'));
  row.append(textElement('td', entry.model, 'version'), name, cert, variantsCell);
  return row;
}

function render() {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const selected = certificationCatalog.filter(entry => {
    if (category.value && entry.category !== category.value) return false;
    if (status.value && (status.value === 'known') !== Boolean(entry.number)) return false;
    const relatedNumbers = (entry.relatedCertificates ?? []).map(certificate => certificate.number);
    const searchIndex = [entry.model, entry.name, entry.number, ...relatedNumbers, ...entry.variants.map(item => item.sku)].join(' ').toLowerCase();
    return words.every(word => searchIndex.includes(word));
  });
  const known = selected.filter(entry => entry.number).length;
  counter.textContent = `${selected.length} 个型号 · ${known} 个有证书编号`;
  body.replaceChildren(...selected.map(tableRow));
  if (!selected.length) {
    const emptyRow = document.createElement('tr');
    const emptyCell = textElement('td', '没有匹配的记录。');
    emptyCell.colSpan = 4;
    emptyRow.append(emptyCell);
    body.append(emptyRow);
  }
}

search.addEventListener('input', render);
category.addEventListener('change', render);
status.addEventListener('change', render);
render();
