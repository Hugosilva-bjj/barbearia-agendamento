const SUPABASE_URL = 'https://njmlcfgofjmyhrxtunxy.supabase.co';
const SUPABASE_KEY = 'sb_publishable_NRWZxgHPXJ4T1f623SYaoQ_OQqdnaLr';
const supabaseClient =
  window.supabase && SUPABASE_KEY && !SUPABASE_KEY.startsWith('COLE_AQUI')
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;

const ADMIN_EMAIL = 'joaohenriquepamplonass@gmail.com';
const ADMIN_PASS = 'joaopamplona';
const ADMIN_AUTH_KEY = 'barberpro_admin_auth_v1';

const STORAGE_KEY = 'barberpro_complete_v2';
const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00'
];

function getTodayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getNextWorkDays(count = 6) {
  const days = [];
  let offset = 0;
  let guard = 0;
  while (days.length < count && guard < 21) {
    const dateStr = getTodayStr(offset);
    const d = new Date(dateStr + 'T12:00:00');
    if (d.getDay() !== 0) {
      days.push(dateStr);
    }
    offset++;
    guard++;
  }
  return days;
}

const defaultData = {
  shopName: 'Barbearia Corte Fino',
  shopPhone: '5511916234642',
  shopInstagram: 'joaoo_henrique_01',
  services: [
    { id: 's1', name: 'Corte Degradê', price: 35, duration: '30 min' },
    { id: 's2', name: 'Corte Social', price: 30, duration: '30 min' },
    { id: 's3', name: 'Barba', price: 25, duration: '25 min' },
    { id: 's4', name: 'Sobrancelha', price: 5, duration: '10 min' },
    { id: 's5', name: 'Corte + Sobrancelha', price: 40, duration: '40 min' },
    { id: 's6', name: 'Corte + Barba', price: 60, duration: '50 min' }
  ],
  barbers: [
    { id: 'b1', name: 'João (Barbeiro)', specialty: 'Degradê & Navalha' }
  ],
  bookings: [],
  expenses: [],
  products: [
    { id: 'p1', name: 'Pomada Efeito Matte 80g', price: 35.00, stock: 12 },
    { id: 'p2', name: 'Óleo para Barba 30ml', price: 40.00, stock: 8 }
  ]
};

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultData;
if (!state.shopPhone || state.shopPhone === '5511999999999') {
  state.shopPhone = '5511916234642';
}
if (!state.shopInstagram || state.shopInstagram === 'barbeariacortefino') {
  state.shopInstagram = 'joaoo_henrique_01';
}
if (!Array.isArray(state.bookings)) state.bookings = [];
if (!Array.isArray(state.expenses)) state.expenses = [];
if (!Array.isArray(state.products)) state.products = [];
if (!Array.isArray(state.services) || state.services.length === 0) state.services = defaultData.services;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updatePendingBadge();
  updateSocialLinks();
}

const initialDays = getNextWorkDays(6);
let selection = {
  serviceId: state.services[0]?.id || null,
  barberId: state.barbers[0]?.id || 'b1',
  date: initialDays[0] || getTodayStr(0),
  time: null
};

let pendingPaymentBookingId = null;

function isAdminAuthenticated() {
  return sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
}

function updateSocialLinks() {
  const cleanShopPhone = String(state.shopPhone || '').replace(/\D/g, '');
  const waUrl = `https://wa.me/${cleanShopPhone}?text=${encodeURIComponent('Olá! Vim pelo site de agendamento da barbearia.')}`;
  const igUrl = `https://instagram.com/${String(state.shopInstagram || '').replace('@', '')}`;

  const topWa = document.getElementById('top-wa-link');
  const topIg = document.getElementById('top-ig-link');
  const heroWa = document.getElementById('hero-wa-btn');
  const heroIg = document.getElementById('hero-ig-btn');

  if (topWa) topWa.href = waUrl;
  if (topIg) topIg.href = igUrl;
  if (heroWa) heroWa.href = waUrl;
  if (heroIg) heroIg.href = igUrl;
}

function switchView(view) {
  const clientSec = document.getElementById('view-client');
  const loginSec = document.getElementById('view-admin-login');
  const adminSec = document.getElementById('view-admin');
  const tabClient = document.getElementById('tab-client');
  const tabAdmin = document.getElementById('tab-admin');

  clientSec.classList.add('hidden');
  loginSec.classList.add('hidden');
  adminSec.classList.add('hidden');

  if (view === 'client') {
    clientSec.classList.remove('hidden');
    tabClient.className = 'px-4 py-1.5 rounded-lg text-sm font-medium transition-all bg-amber-500 text-zinc-950 shadow';
    tabAdmin.className = 'px-4 py-1.5 rounded-lg text-sm font-medium transition-all text-zinc-400 hover:text-white flex items-center gap-1.5';
    renderClientView();
    return;
  }

  tabAdmin.className = 'px-4 py-1.5 rounded-lg text-sm font-medium transition-all bg-amber-500 text-zinc-950 shadow flex items-center gap-1.5';
  tabClient.className = 'px-4 py-1.5 rounded-lg text-sm font-medium transition-all text-zinc-400 hover:text-white';

  if (isAdminAuthenticated()) {
    adminSec.classList.remove('hidden');
    renderAdmin();
  } else {
    loginSec.classList.remove('hidden');
    const errEl = document.getElementById('admin-login-error');
    if (errEl) errEl.classList.add('hidden');
  }
}

function handleAdminLogin(e) {
  e.preventDefault();
  const email = document.getElementById('admin-email-input').value.trim().toLowerCase();
  const pass = document.getElementById('admin-password-input').value;
  const errEl = document.getElementById('admin-login-error');

  if (email === ADMIN_EMAIL.toLowerCase() && pass === ADMIN_PASS) {
    sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
    if (errEl) errEl.classList.add('hidden');
    switchView('admin');
  } else if (errEl) {
    errEl.classList.remove('hidden');
  }
}

function logoutAdmin() {
  sessionStorage.removeItem(ADMIN_AUTH_KEY);
  document.getElementById('admin-password-input').value = '';
  switchView('client');
}

function switchAdminTab(tab) {
  const sAgenda = document.getElementById('admin-section-agenda');
  const sFin = document.getElementById('admin-section-financeiro');
  const sProd = document.getElementById('admin-section-produtos');
  const bAgenda = document.getElementById('subtab-agenda');
  const bFin = document.getElementById('subtab-financeiro');
  const bProd = document.getElementById('subtab-produtos');

  sAgenda.classList.add('hidden');
  sFin.classList.add('hidden');
  sProd.classList.add('hidden');
  bAgenda.className = 'px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 text-zinc-300 hover:bg-zinc-800 transition';
  bFin.className = 'px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 text-zinc-300 hover:bg-zinc-800 transition';
  bProd.className = 'px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 text-zinc-300 hover:bg-zinc-800 transition';

  if (tab === 'agenda') {
    sAgenda.classList.remove('hidden');
    bAgenda.className = 'px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-zinc-950 transition';
    renderAdmin();
  } else if (tab === 'financeiro') {
    sFin.classList.remove('hidden');
    bFin.className = 'px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-zinc-950 transition';
    renderFinanceiro();
  } else if (tab === 'produtos') {
    sProd.classList.remove('hidden');
    bProd.className = 'px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-zinc-950 transition';
    renderProdutos();
  }
}

async function fetchBusyTimes(dateStr) {
  const localBusy = state.bookings
    .filter(bk => bk.date === dateStr && bk.status !== 'canceled')
    .map(bk => bk.time);

  if (!supabaseClient) return localBusy;

  const { data, error } = await supabaseClient
    .from('agendamentos')
    .select('horario')
    .eq('data_agendamento', dateStr)
    .neq('status', 'canceled');

  if (error) {
    console.warn('Não foi possível consultar horários no Supabase:', error.message);
    return localBusy;
  }

  const remoteBusy = (data || []).map(row => row.horario);
  return [...new Set([...localBusy, ...remoteBusy])];
}

// CLIENTE
async function renderClientView() {
  document.getElementById('shop-name-display').textContent = state.shopName;
  updateSocialLinks();

  const workDays = getNextWorkDays(6);
  if (!workDays.includes(selection.date)) {
    selection.date = workDays[0] || getTodayStr(0);
  }

  const servicesEl = document.getElementById('services-list');
  servicesEl.innerHTML = state.services.map(s => {
    const active = selection.serviceId === s.id;
    return `
      <button type="button" onclick="selectService('${s.id}')"
        class="text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
          active ? 'bg-amber-500/10 border-amber-500 shadow-sm' : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
        }">
        <div class="flex justify-between items-start gap-2">
          <span class="font-semibold text-sm text-white">${s.name}</span>
          <span class="font-bold text-sm text-emerald-400 whitespace-nowrap">R$ ${Number(s.price).toFixed(2).replace('.', ',')}</span>
        </div>
        <span class="text-xs text-zinc-400 mt-1 block">⏱ ${s.duration}</span>
      </button>
    `;
  }).join('');

  const datesEl = document.getElementById('quick-dates');
  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const todayStr = getTodayStr(0);
  const tomorrowStr = getTodayStr(1);

  datesEl.innerHTML = workDays.map(dateStr => {
    const d = new Date(dateStr + 'T12:00:00');
    const dayName = dateStr === todayStr ? 'Hoje' : dateStr === tomorrowStr ? 'Amanhã' : weekDays[d.getDay()];
    const dayNum = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
    const active = selection.date === dateStr;
    return `
      <button type="button" onclick="selectDate('${dateStr}')"
        class="px-4 py-2.5 rounded-xl border text-center min-w-[84px] transition cursor-pointer ${
          active ? 'bg-amber-500 text-zinc-950 border-amber-500 font-bold' : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
        }">
        <div class="text-xs opacity-80">${dayName}</div>
        <div class="text-sm mt-0.5">${dayNum}</div>
      </button>
    `;
  }).join('');

  const [y, m, day] = selection.date.split('-');
  document.getElementById('selected-date-label').textContent = `${day}/${m}/${y}`;

  const busyTimes = await fetchBusyTimes(selection.date);

  if (busyTimes.includes(selection.time)) selection.time = null;

  const slotsEl = document.getElementById('time-slots');
  slotsEl.innerHTML = TIME_SLOTS.map(t => {
    const isBusy = busyTimes.includes(t);
    const isSelected = selection.time === t;
    if (isBusy) {
      return `<button type="button" disabled class="py-2 rounded-xl text-xs font-medium bg-zinc-950/50 border border-zinc-800/50 text-zinc-600 line-through cursor-not-allowed">${t}</button>`;
    }
    return `
      <button type="button" onclick="selectTime('${t}')"
        class="py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
          isSelected ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow' : 'bg-zinc-950 border-zinc-800 text-zinc-200 hover:border-amber-500/60'
        }">
        ${t}
      </button>
    `;
  }).join('');

  updateSummary();
}

function selectService(id) { selection.serviceId = id; renderClientView(); }
function selectDate(date) { selection.date = date; selection.time = null; renderClientView(); }
function selectTime(time) { selection.time = time; renderClientView(); }

function updateSummary() {
  const srv = state.services.find(s => s.id === selection.serviceId);
  document.getElementById('summary-service').textContent = srv ? srv.name : '—';
  const [, m, d] = selection.date.split('-');
  document.getElementById('summary-datetime').textContent = selection.time ? `${d}/${m} às ${selection.time}` : 'Selecione horário';
  document.getElementById('summary-price').textContent = srv ? `R$ ${Number(srv.price).toFixed(2).replace('.', ',')}` : 'R$ 0,00';
}

async function confirmBooking(e) {
  e.preventDefault();
  if (!selection.time) {
    alert('Selecione um horário disponível!');
    return;
  }

  const srv = state.services.find(s => s.id === selection.serviceId) || state.services[0];
  const brb = state.barbers[0] || { id: 'b1', name: 'Barbeiro' };
  const name = document.getElementById('client-name').value.trim();
  const phone = document.getElementById('client-phone').value.trim();
  const ig = document.getElementById('client-instagram').value.trim();

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from('agendamentos')
      .insert([{
        nome_cliente: name,
        telefone: phone,
        servico: srv.name,
        valor: Number(srv.price),
        forma_pagamento: 'A definir',
        data_agendamento: selection.date,
        horario: selection.time,
        status: 'confirmed'
      }]);

    if (error) {
      alert('Erro ao salvar no Supabase: ' + error.message);
      return;
    }
  }

  const newBk = {
    id: 'bk_' + Date.now(),
    clientName: name,
    clientPhone: phone,
    clientInstagram: ig,
    serviceId: srv.id,
    serviceName: srv.name,
    price: Number(srv.price),
    barberId: brb.id,
    barberName: brb.name,
    date: selection.date,
    time: selection.time,
    status: 'confirmed',
    paymentMethod: null
  };

  state.bookings.push(newBk);
  saveState();

  const [y, m, d] = newBk.date.split('-');
  const priceFormatted = `R$ ${Number(srv.price).toFixed(2).replace('.', ',')}`;
  document.getElementById('modal-booking-details').innerHTML = `
    <strong>${name}</strong>, horário reservado na <strong>${state.shopName}</strong>!<br><br>
    📅 <strong>${d}/${m}/${y}</strong> às <strong>${newBk.time}</strong><br>
    ✂ <strong>${srv.name}</strong> (${priceFormatted})<br>
    📱 Seu WhatsApp: <strong>${phone}</strong>
  `;

  const cleanShopPhone = String(state.shopPhone || '').replace(/\D/g, '');
  const msg = encodeURIComponent(
    `Olá! Gostaria de confirmar meu agendamento na *${state.shopName}*:\n` +
    `• *Nome:* ${name}\n` +
    `• *Telefone:* ${phone}\n` +
    `• *Serviço:* ${srv.name} (${priceFormatted})\n` +
    `• *Data:* ${d}/${m}/${y} às *${newBk.time}*`
  );
  const waShareUrl = `https://wa.me/${cleanShopPhone}?text=${msg}`;
  document.getElementById('whatsapp-share-btn').href = waShareUrl;
  document.getElementById('success-modal').classList.remove('hidden');
  document.getElementById('success-modal').classList.add('flex');

  window.open(waShareUrl, '_blank', 'noopener,noreferrer');

  document.getElementById('booking-form').reset();
  selection.time = null;
  renderClientView();
}

function closeSuccessModal() {
  document.getElementById('success-modal').classList.add('hidden');
  document.getElementById('success-modal').classList.remove('flex');
}

// ADMIN AGENDA
function renderAdmin() {
  if (!isAdminAuthenticated()) return;

  const dateInput = document.getElementById('admin-filter-date');
  if (!dateInput.value) dateInput.value = selection.date || getTodayStr(0);
  const filterDate = dateInput.value;

  const filtered = state.bookings
    .filter(bk => bk.date === filterDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const active = filtered.filter(b => b.status !== 'canceled');
  const completed = filtered.filter(b => b.status === 'completed');
  document.getElementById('kpi-count').textContent = active.length;
  document.getElementById('kpi-expected').textContent = `R$ ${active.reduce((s, b) => s + Number(b.price || 0), 0).toFixed(2).replace('.', ',')}`;
  document.getElementById('kpi-completed').textContent = `R$ ${completed.reduce((s, b) => s + Number(b.price || 0), 0).toFixed(2).replace('.', ',')}`;
  document.getElementById('kpi-done-count').textContent = completed.length;

  const [y, m, d] = filterDate.split('-');
  document.getElementById('admin-date-title').textContent = `Data: ${d}/${m}/${y}`;

  const listEl = document.getElementById('admin-bookings-list');
  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="p-8 text-center text-sm text-zinc-500">Nenhum agendamento neste dia.</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(bk => {
    const badge = {
      confirmed: '<span class="px-2 py-0.5 rounded-full text-xs bg-amber-500/15 text-amber-400">Confirmado</span>',
      completed: `<span class="px-2 py-0.5 rounded-full text-xs bg-emerald-500/15 text-emerald-400">Concluído (${bk.paymentMethod || 'Dinheiro'})</span>`,
      canceled: '<span class="px-2 py-0.5 rounded-full text-xs bg-red-500/15 text-red-400">Cancelado</span>'
    }[bk.status];

    const cleanPhone = String(bk.clientPhone || '').replace(/\D/g, '');
    const waNumber = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(`Olá ${bk.clientName}, tudo bem? Confirmando seu horário na ${state.shopName}!`)}`;
    const igLink = bk.clientInstagram ? `https://instagram.com/${bk.clientInstagram.replace('@', '')}` : '#';

    return `
      <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-950/40 transition">
        <div class="flex items-center gap-3">
          <div class="bg-zinc-950 border border-zinc-800 px-3 py-2 rounded-xl text-center min-w-[64px]">
            <span class="text-sm font-bold text-amber-400">${bk.time}</span>
          </div>
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-semibold text-white">${bk.clientName}</span>
              ${badge}
            </div>
            <p class="text-xs text-zinc-400 mt-0.5">${bk.serviceName} • <span class="text-zinc-300">${bk.clientPhone || ''}</span> • <span class="text-emerald-400 font-semibold">R$ ${Number(bk.price || 0).toFixed(2).replace('.', ',')}</span></p>
          </div>
        </div>

        <div class="flex items-center gap-2 flex-wrap self-end sm:self-center">
          <a href="${waLink}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-400 text-xs font-medium">WhatsApp</a>
          ${bk.clientInstagram ? `<a href="${igLink}" target="_blank" class="px-2.5 py-1 rounded-lg bg-pink-600/20 text-pink-400 text-xs font-medium">Instagram</a>` : ''}
          ${bk.status === 'confirmed' ? `
            <button onclick="promptPayment('${bk.id}')" class="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">✓ Concluir</button>
            <button onclick="updateStatus('${bk.id}', 'canceled')" class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:text-red-400 text-zinc-300 text-xs">Cancelar</button>
          ` : ''}
          <button onclick="deleteBooking('${bk.id}')" class="text-zinc-500 hover:text-red-400 text-xs px-1">🗑</button>
        </div>
      </div>
    `;
  }).join('');
}

function promptPayment(id) {
  pendingPaymentBookingId = id;
  document.getElementById('payment-modal-info').textContent = 'Selecione como o cliente efetuou o pagamento:';
  document.getElementById('payment-modal').classList.remove('hidden');
  document.getElementById('payment-modal').classList.add('flex');
}

function confirmPayment(method) {
  if (pendingPaymentBookingId) {
    const bk = state.bookings.find(b => b.id === pendingPaymentBookingId);
    if (bk) {
      bk.status = 'completed';
      bk.paymentMethod = method;
      saveState();
      renderAdmin();
    }
  }
  closePaymentModal();
}

function closePaymentModal() {
  pendingPaymentBookingId = null;
  document.getElementById('payment-modal').classList.add('hidden');
  document.getElementById('payment-modal').classList.remove('flex');
}

function updateStatus(id, status) {
  const bk = state.bookings.find(b => b.id === id);
  if (bk) {
    bk.status = status;
    saveState();
    renderAdmin();
  }
}

function deleteBooking(id) {
  if (confirm('Deseja excluir este registro?')) {
    state.bookings = state.bookings.filter(b => b.id !== id);
    saveState();
    renderAdmin();
  }
}

// FINANCEIRO, LUCRO & CORTES MAIS VENDIDOS
function renderFinanceiro() {
  const completed = state.bookings.filter(b => b.status === 'completed');
  const sumPix = completed.filter(b => b.paymentMethod === 'Pix').reduce((s, b) => s + Number(b.price || 0), 0);
  const sumDeb = completed.filter(b => b.paymentMethod === 'Débito').reduce((s, b) => s + Number(b.price || 0), 0);
  const sumCred = completed.filter(b => b.paymentMethod === 'Crédito').reduce((s, b) => s + Number(b.price || 0), 0);
  const sumDin = completed.filter(b => !b.paymentMethod || b.paymentMethod === 'Dinheiro').reduce((s, b) => s + Number(b.price || 0), 0);

  document.getElementById('fin-pix').textContent = `R$ ${sumPix.toFixed(2).replace('.', ',')}`;
  document.getElementById('fin-deb').textContent = `R$ ${sumDeb.toFixed(2).replace('.', ',')}`;
  document.getElementById('fin-cred').textContent = `R$ ${sumCred.toFixed(2).replace('.', ',')}`;
  document.getElementById('fin-din').textContent = `R$ ${sumDin.toFixed(2).replace('.', ',')}`;

  const bruto = completed.reduce((s, b) => s + Number(b.price || 0), 0);
  const vendasProdutos = completed
    .filter(b => b.isProductSale || String(b.serviceName || '').startsWith('Produto:'))
    .reduce((s, b) => s + Number(b.price || 0), 0);
  const despesas = state.expenses.reduce((s, e) => s + Number(e.price || 0), 0);
  const lucro = bruto - despesas;

  document.getElementById('summary-bruto').textContent = `R$ ${bruto.toFixed(2).replace('.', ',')}`;
  document.getElementById('summary-produtos').textContent = `R$ ${vendasProdutos.toFixed(2).replace('.', ',')}`;
  document.getElementById('summary-despesas').textContent = `R$ ${despesas.toFixed(2).replace('.', ',')}`;
  document.getElementById('summary-lucro').textContent = `R$ ${lucro.toFixed(2).replace('.', ',')}`;

  // Ranking dos serviços / cortes mais vendidos
  const serviceCounts = {};
  completed.forEach(item => {
    const label = item.serviceName || 'Serviço';
    if (label.startsWith('Produto:')) return;
    if (!serviceCounts[label]) {
      serviceCounts[label] = { name: label, count: 0, total: 0 };
    }
    serviceCounts[label].count += 1;
    serviceCounts[label].total += Number(item.price || 0);
  });

  const rankedServices = Object.values(serviceCounts).sort((a, b) => b.count - a.count || b.total - a.total);
  const topSrvEl = document.getElementById('top-services-list');

  if (rankedServices.length === 0) {
    topSrvEl.innerHTML = `<div class="p-4 text-center text-xs text-zinc-500 bg-zinc-950 rounded-xl border border-zinc-800">Conclua atendimentos para ver os cortes que mais saem.</div>`;
  } else {
    topSrvEl.innerHTML = rankedServices.map((srv, idx) => `
      <div class="flex items-center justify-between bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 rounded-xl">
        <div>
          <span class="font-semibold text-white">${idx + 1}º ${srv.name}</span>
          <span class="text-xs text-zinc-400 block">${srv.count} ${srv.count === 1 ? 'venda' : 'vendas'}</span>
        </div>
        <span class="font-bold text-emerald-400 text-xs">R$ ${srv.total.toFixed(2).replace('.', ',')}</span>
      </div>
    `).join('');
  }

  const expList = document.getElementById('expenses-list');
  if (state.expenses.length === 0) {
    expList.innerHTML = `<div class="p-6 text-center text-xs text-zinc-500">Nenhuma despesa lançada.</div>`;
    return;
  }
  expList.innerHTML = state.expenses.map(e => `
    <div class="p-4 flex items-center justify-between text-sm">
      <div>
        <span class="font-medium text-white">${e.desc}</span>
        <span class="text-xs text-zinc-400 block mt-0.5">${e.date}</span>
      </div>
      <div class="flex items-center gap-3">
        <span class="font-bold text-red-400">- R$ ${Number(e.price || 0).toFixed(2).replace('.', ',')}</span>
        <button onclick="removeExpense('${e.id}')" class="text-zinc-500 hover:text-red-400 text-xs">✕</button>
      </div>
    </div>
  `).join('');
}

function addExpense(e) {
  e.preventDefault();
  const desc = document.getElementById('exp-desc').value.trim();
  const price = parseFloat(document.getElementById('exp-val').value);
  const date = document.getElementById('exp-date').value || getTodayStr(0);

  state.expenses.push({ id: 'exp_' + Date.now(), desc, price, date });
  saveState();
  document.getElementById('exp-desc').value = '';
  document.getElementById('exp-val').value = '';
  renderFinanceiro();
}

function removeExpense(id) {
  state.expenses = state.expenses.filter(e => e.id !== id);
  saveState();
  renderFinanceiro();
}

// PRODUTOS
function renderProdutos() {
  const pList = document.getElementById('products-list');
  if (state.products.length === 0) {
    pList.innerHTML = `<div class="p-6 text-center text-xs text-zinc-500">Nenhum produto cadastrado.</div>`;
    return;
  }
  pList.innerHTML = state.products.map(p => `
    <div class="p-4 flex items-center justify-between text-sm">
      <div>
        <span class="font-medium text-white">${p.name}</span>
        <span class="text-xs text-zinc-400 block mt-0.5">Estoque: <strong class="text-zinc-200">${p.stock}</strong> un • R$ ${Number(p.price || 0).toFixed(2).replace('.', ',')}</span>
      </div>
      <div class="flex items-center gap-2">
        <button onclick="sellProduct('${p.id}')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-3 py-1.5 rounded-lg text-xs">Vender (1 un)</button>
        <button onclick="removeProduct('${p.id}')" class="text-zinc-500 hover:text-red-400 text-xs px-2">🗑</button>
      </div>
    </div>
  `).join('');
}

function addProduct(e) {
  e.preventDefault();
  const name = document.getElementById('prod-name').value.trim();
  const price = parseFloat(document.getElementById('prod-price').value);
  const stock = parseInt(document.getElementById('prod-stock').value, 10);

  state.products.push({ id: 'p_' + Date.now(), name, price, stock });
  saveState();
  document.getElementById('prod-name').value = '';
  document.getElementById('prod-price').value = '';
  document.getElementById('prod-stock').value = '';
  renderProdutos();
}

function sellProduct(id) {
  const p = state.products.find(x => x.id === id);
  if (p && p.stock > 0) {
    p.stock--;
    state.bookings.push({
      id: 'bk_prod_' + Date.now(),
      clientName: 'Venda Balcão (' + p.name + ')',
      clientPhone: '',
      serviceName: 'Produto: ' + p.name,
      price: Number(p.price),
      barberName: 'Balcão',
      date: getTodayStr(0),
      time: '12:00',
      status: 'completed',
      paymentMethod: 'Pix',
      isProductSale: true
    });
    saveState();
    renderProdutos();
    alert(`Venda de ${p.name} registrada e estoque atualizado!`);
  } else {
    alert('Produto sem estoque!');
  }
}

function removeProduct(id) {
  state.products = state.products.filter(p => p.id !== id);
  saveState();
  renderProdutos();
}

// CONFIGURAÇÕES
function openSettingsModal() {
  if (!isAdminAuthenticated()) {
    switchView('admin');
    return;
  }
  document.getElementById('cfg-shop-name').value = state.shopName;
  document.getElementById('cfg-shop-phone').value = state.shopPhone;
  document.getElementById('cfg-shop-instagram').value = state.shopInstagram || '';
  renderSettingsServices();
  document.getElementById('settings-modal').classList.remove('hidden');
  document.getElementById('settings-modal').classList.add('flex');
}

function closeSettingsModal() {
  document.getElementById('settings-modal').classList.add('hidden');
  document.getElementById('settings-modal').classList.remove('flex');
  renderClientView();
  renderAdmin();
}

function saveShopInfo() {
  state.shopName = document.getElementById('cfg-shop-name').value.trim() || state.shopName;
  state.shopPhone = document.getElementById('cfg-shop-phone').value.replace(/\D/g, '') || state.shopPhone;
  state.shopInstagram = document.getElementById('cfg-shop-instagram').value.replace('@', '').trim() || state.shopInstagram;
  saveState();
  alert('Configurações salvas!');
}

function renderSettingsServices() {
  const el = document.getElementById('cfg-services-list');
  el.innerHTML = state.services.map(s => `
    <div class="flex items-center justify-between bg-zinc-950 border border-zinc-800 px-3 py-2 rounded-xl text-xs">
      <span><strong>${s.name}</strong> — R$ ${Number(s.price || 0).toFixed(2).replace('.', ',')}</span>
      <button onclick="removeService('${s.id}')" class="text-red-400 font-semibold">Remover</button>
    </div>
  `).join('');
}

function addNewService() {
  const name = document.getElementById('new-srv-name').value.trim();
  const price = parseFloat(document.getElementById('new-srv-price').value);
  if (!name || isNaN(price)) return;
  state.services.push({ id: 's_' + Date.now(), name, price, duration: '30 min' });
  saveState();
  document.getElementById('new-srv-name').value = '';
  document.getElementById('new-srv-price').value = '';
  renderSettingsServices();
}

function removeService(id) {
  state.services = state.services.filter(s => s.id !== id);
  saveState();
  renderSettingsServices();
}

function updatePendingBadge() {
  const today = getTodayStr(0);
  const count = state.bookings.filter(b => b.date === today && b.status === 'confirmed').length;
  const badge = document.getElementById('pending-badge');
  if (badge) badge.textContent = count;
}

// Inicialização
saveState();
renderClientView();