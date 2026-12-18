let DB = { S: [], P: {} };
let curCat = '전체';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

async function init() {
  try {
    const res = await fetch('data/catalog.json');
    DB = await res.json();
    setupCats();
    renderProducts();
    setupMatch();
    renderPartKeys();
    handleRoute();
  } catch (e) {
    $('#list').innerHTML = '<div class="empty">데이터(data/catalog.json)를 불러오지 못했습니다. 로컬에서 열 경우 Live Server 등을 사용하거나 GitHub Pages에 올려주세요.</div>';
  }
}

function handleRoute() {
  const hash = location.hash.slice(1) || 'products';
  $$('nav a').forEach(a => a.classList.toggle('on', a.dataset.k === hash.split('/')[0]));
  $$('.v').forEach(v => v.hidden = true);

  if (hash.startsWith('detail/')) {
    const id = hash.split('/')[1];
    renderDetail(id);
    $('#v-detail').hidden = false;
  } else if (hash === 'match') {
    $('#v-match').hidden = false;
  } else if (hash === 'parts') {
    $('#v-parts').hidden = false;
  } else {
    $('#v-products').hidden = false;
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', handleRoute);

function setupCats() {
  const cats = ['전체', ...new Set(DB.S.map(x => x.c))];
  $('#cats').innerHTML = cats.map(c => 
    `<button class="chip ${c===curCat?'on':''}" data-c="${c}">${c}</button>`
  ).join('');
  $('#cats').addEventListener('click', e => {
    if (!e.target.dataset.c) return;
    curCat = e.target.dataset.c;
    $$('#cats .chip').forEach(b => b.classList.toggle('on', b.dataset.c === curCat));
    renderProducts();
  });
  $('#s').addEventListener('input', renderProducts);
}

function renderProducts() {
  const q = $('#s').value.trim().toLowerCase();
  const list = DB.S.filter(x => {
    if (curCat !== '전체' && x.c !== curCat) return false;
    if (!q) return true;
    const hitSeries = (x.n + x.c + x.id).toLowerCase().includes(q);
    const hitModel = x.m.some(m => m[0].toLowerCase().includes(q));
    return hitSeries || hitModel;
  });

  if (!list.length) {
    $('#list').innerHTML = '<div class="empty">검색 결과가 없습니다.</div>';
    return;
  }

  $('#list').innerHTML = list.map(x => `
    <a class="card" href="#detail/${x.id}">
      <div class="photo"><span>${x.id.toUpperCase()}</span></div>
      <div class="t">
        <span class="badge">${x.c}</span>
        <b>${x.n}</b>
        <span class="sub">모델 ${x.m.length}종 ${x.pg ? `· 카탈로그 p.${x.pg}` : ''}</span>
      </div>
    </a>
  `).join('');
}

function setupMatch() {
  const cats = [...new Set(DB.S.map(x => x.c))];
  $('#f-cat').innerHTML = '<option value="">전체</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join('');
  ['#f-cat', '#f-hp', '#f-w', '#f-kg'].forEach(sel => $(sel).addEventListener('input', runMatch));
  runMatch();
}

function runMatch() {
  const cat = $('#f-cat').value;
  const hp = parseFloat($('#f-hp').value);
  const w = parseFloat($('#f-w').value);
  const kg = parseFloat($('#f-kg').value);

  const hits = [];
  DB.S.forEach(s => {
    if (cat && s.c !== cat) return;
    s.m.forEach(m => {
      // [model, hpMin, hpMax, weight, width, depth, bladeType, blades, note]
      const [name, hpMin, hpMax, weight, width, depth, _, blades, note] = m;
      if (!isNaN(hp)) {
        if ((hpMin && hp < hpMin) || (hpMax && hp > hpMax)) return;
      }
      if (!isNaN(w) && width) {
        if (Math.abs(width - w) > 5) return;
      }
      if (!isNaN(kg) && weight) {
        if (Math.abs(weight - kg) > kg * 0.1) return;
      }
      hits.push({ s, m });
    });
  });

  if (!hits.length) {
    $('#out').innerHTML = '<div class="empty">조건에 맞는 모델이 없습니다. 조건을 조금 넓혀보세요.</div>';
    return;
  }

  $('#out').innerHTML = hits.map(({ s, m }) => `
    <a class="row" href="#detail/${s.id}">
      <div>
        <span class="badge">${s.c}</span> <b>${m[0]}</b> <span class="sub">(${s.n})</span>
      </div>
      <div class="sub">
        적정마력: ${m[1]||'-'}~${m[2]||'-'}PS · 중량: ${m[3]||'-'}kg · 작업폭: ${m[4]||'-'}cm ${m[8]?`· ${m[8]}`:''}
      </div>
    </a>
  `).join('');
}

function renderPartKeys() {
  const keys = Object.keys(DB.P);
  $('#pk').innerHTML = keys.map(k => `
    <div class="card" onclick="openPartSheet('${k}')">
      <div class="t"><b>${k}</b><span class="sub">부품 섹션 ${DB.P[k].length}개</span></div>
    </div>
  `).join('');

  $('#gq').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    if (q.length < 2) { $('#gr').innerHTML = ''; return; }
    const hits = [];
    for (const [sheet, secs] of Object.entries(DB.P)) {
      secs.forEach(sec => {
        sec.d.forEach(row => {
          const [no, pno, pname, qty, spec, note] = row;
          if ((pno + pname + spec).toLowerCase().includes(q)) {
            hits.push({ sheet, sec: sec.n, row });
          }
        });
      });
    }
    if (!hits.length) {
      $('#gr').innerHTML = '<div class="empty">일치하는 부품이 없습니다.</div>';
      return;
    }
    $('#gr').innerHTML = `<div class="box sc"><table>
      <thead><tr><th>시트/부위</th><th>도번</th><th>부품명</th><th>규격</th><th>비고</th></tr></thead>
      <tbody>${hits.slice(0, 50).map(h => `
        <tr>
          <td>${h.sheet} · ${h.sec}</td>
          <td><b>${h.row[1]}</b></td>
          <td>${h.row[2]}</td>
          <td>${h.row[4]||''}</td>
          <td>${h.row[5]||''}</td>
        </tr>`).join('')}
      </tbody></table></div>`;
  });
}

window.openPartSheet = function(k) {
  const secs = DB.P[k] || [];
  let html = `<a class="back" href="#parts">← 목록으로</a><h2>${k} 부품 리스트</h2>`;
  secs.forEach(sec => {
    html += `<div class="box"><h3>${sec.n}</h3><div class="pp">
      <div class="dg">
        ${(sec.i||[]).map(img => `<img src="images/${img}.png" alt="${sec.n}" onerror="this.style.display='none'" onclick="zoomImg(this.src)">`).join('')}
      </div>
      <div class="sc"><table>
        <thead><tr><th>No</th><th>부품번호</th><th>부품명</th><th>규격</th><th>비고</th></tr></thead>
        <tbody>${sec.d.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[4]||''}</td><td>${r[5]||''}</td></tr>`).join('')}</tbody>
      </table></div>
    </div></div>`;
  });
  $('#v-detail').innerHTML = html;
  $$('.v').forEach(v => v.hidden = true);
  $('#v-detail').hidden = false;
  window.scrollTo(0, 0);
};

function renderDetail(id) {
  const s = DB.S.find(x => x.id === id);
  if (!s) return;
  let html = `<a class="back" href="#products">← 전체 제품으로</a>
    <h2><span class="badge">${s.c}</span> ${s.n}</h2>`;
  if (s.m.length) {
    html += `<div class="box sc"><h3>주요 사양</h3><table>
      <thead><tr><th>모델명</th><th>적정마력(PS)</th><th>무게(kg)</th><th>작업폭(cm)</th><th>경운깊이(cm)</th><th>날수</th><th>비고</th></tr></thead>
      <tbody>${s.m.map(m => `<tr>
        <td><b>${m[0]}</b></td><td>${m[1]||'-'}~${m[2]||'-'}</td><td>${m[3]||'-'}</td>
        <td>${m[4]||'-'}</td><td>${m[5]||'-'}</td><td>${m[7]||'-'}</td><td>${m[8]||'-'}</td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  }
  if (s.sh && s.sh.length) {
    html += `<h3>관련 구조도·부품</h3><div class="bar">` +
      s.sh.map(k => `<button class="chip" onclick="openPartSheet('${k}')">${k} 부품표 보기</button>`).join('') +
      `</div>`;
  }
  $('#v-detail').innerHTML = html;
}

window.zoomImg = function(src) {
  const zv = $('#zv');
  zv.innerHTML = `<img src="${src}">`;
  zv.hidden = false;
};
$('#zv').addEventListener('click', () => $('#zv').hidden = true);

init();
