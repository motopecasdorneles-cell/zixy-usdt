import React, { useState, useMemo, useEffect } from 'react';
import {
  Wallet,
  KeyRound,
  Lock,
  Copy,
  LogOut,
  AlertTriangle,
  ShieldCheck,
  Smartphone,
  Coins,
  Receipt,
  Calendar,
  History,
  MessageCircle,
  Sparkles,
} from 'lucide-react';

const DEFAULT_ADMIN_PASSWORD = '2026';
const FEE_RATE = 0.005; // 0.5% para a Tesouraria
const WHATSAPP_NUMBER = '5545991573102';
const BRAND_NAME = 'Tio Patinhas';

function buildWhatsAppUrl(messageText) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(messageText)}`;
}

const INITIAL_USERS = [
  {
    id: 'usr-admin',
    name: 'Administrador Tio Patinhas',
    email: 'admin@zixy.app',
    role: 'admin',
    balance: 2500.0,
    totpSecret: 'JBSWY3DPEHPK3PXP',
    totpEnabled: true,
    invitedBy: 'FUNDADOR',
    joinedAt: '2026-01-10',
  },
  {
    id: 'usr-lucas',
    name: 'Lucas Silva',
    email: 'lucas.silva@gmail.com',
    role: 'user',
    balance: 480.0,
    totpSecret: 'KBSWY3DPEHPK3PXQ',
    totpEnabled: true,
    invitedBy: '',
    joinedAt: '2026-01-15',
  },
  {
    id: 'usr-mariana',
    name: 'Mariana Costa',
    email: 'mariana.costa@gmail.com',
    role: 'user',
    balance: 315.5,
    totpSecret: 'LBSWY3DPEHPK3PXR',
    totpEnabled: true,
    invitedBy: 'AMIGO-VIP',
    joinedAt: '2026-01-18',
  },
];

const INITIAL_INVITES = [
  { code: '', email: '', usedBy: 'lucas.silva@gmail.com', createdAt: '2026-01-10' },
  { code: 'AMIGO-VIP', email: '', usedBy: 'mariana.costa@gmail.com', createdAt: '2026-01-12' },
  { code: 'CHUPALULA', email: '', usedBy: null, createdAt: '2026-02-01' },
];

const INITIAL_TRANSACTIONS = [
  {
    id: 'tx-101',
    type: 'internal_transfer',
    fromId: 'usr-admin',
    fromName: 'Administrador Tio Patinhas',
    toId: 'usr-lucas',
    toName: 'Lucas Silva',
    amount: 500.0,
    fee: 2.5,
    netAmount: 497.5,
    note: 'Liquidação interna inicial',
    createdAt: '2026-11-28 14:20',
    timestamp: Date.parse('2026-11-28T14:20:00'),
    status: 'completed',
  },
  {
    id: 'tx-102',
    type: 'internal_transfer',
    fromId: 'usr-lucas',
    fromName: 'Lucas Silva',
    toId: 'usr-mariana',
    toName: 'Mariana Costa',
    amount: 100.0,
    fee: 0.5,
    netAmount: 99.5,
    note: 'Divisão de despesa',
    createdAt: '2026-12-02 18:05',
    timestamp: Date.parse('2026-12-02T18:05:00'),
    status: 'completed',
  },
];

function generateTotpCode(secret, stepOffset = 0) {
  const epochStep = Math.floor(Date.now() / 30000) + stepOffset;
  let hash = 0;
  const combined = `${secret}:${epochStep}`;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash * 31 + combined.charCodeAt(i)) % 1000000;
  }
  return String(hash).padStart(6, '0');
}

function verifyTotpCode(secret, token) {
  const clean = (token || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  return [-1, 0, 1].some((offset) => generateTotpCode(secret, offset) === clean);
}

function generateBase32Secret() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let result = '';
  for (let i = 0; i < 16; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function parseTxTimestamp(tx) {
  if (typeof tx.timestamp === 'number' && !Number.isNaN(tx.timestamp)) return tx.timestamp;
  const raw = tx.createdAt || '';
  const match = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/);
  if (match) {
    return new Date(`${match[3]}-${match[2]}-${match[1]}T${match[4]}:${match[5]}:00`).getTime();
  }
  const iso = new Date(raw.replace(' ', 'T')).getTime();
  return Number.isNaN(iso) ? Date.now() : iso;
}

function MascotBadge({ onClick, size = 'md' }) {
  const dims = size === 'lg' ? 'w-14 h-14 text-xl' : 'w-10 h-10 text-sm';
  return (
    <button
      type="button"
      onClick={onClick}
      title={BRAND_NAME}
      className={`${dims} rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-600 text-slate-950 font-black flex items-center justify-center shadow-lg shadow-amber-500/20 border border-amber-200/60 active:scale-95 transition shrink-0 select-none`}
    >
      TP$
    </button>
  );
}

export default function App() {
  const [users, setUsers] = useState(() => {
    try {
      const saved = localStorage.getItem('zixy_users_v1');
      return saved ? JSON.parse(saved) : INITIAL_USERS;
    } catch {
      return INITIAL_USERS;
    }
  });

  const [invites, setInvites] = useState(() => {
    try {
      const saved = localStorage.getItem('zixy_invites_v1');
      const parsed = saved ? JSON.parse(saved) : [];
      const list = Array.isArray(parsed) ? parsed : [];
      const merged = [...list];
      for (const initInvite of INITIAL_INVITES) {
        const exists = merged.some(
          (item) => (item.code || '').toUpperCase() === (initInvite.code || '').toUpperCase()
        );
        if (!exists) merged.push(initInvite);
      }
      return merged;
    } catch {
      return INITIAL_INVITES;
    }
  });

  const [transactions, setTransactions] = useState(() => {
    try {
      const saved = localStorage.getItem('zixy_tx_v1');
      return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  });

  const [treasuryBalance, setTreasuryBalance] = useState(() => {
    try {
      const saved = localStorage.getItem('zixy_treasury_v1');
      return saved ? parseFloat(saved) : 3.0;
    } catch {
      return 3.0;
    }
  });

  const [adminPassword] = useState(() => {
    try {
      return localStorage.getItem('zixy_admin_pwd_v1') || DEFAULT_ADMIN_PASSWORD;
    } catch {
      return DEFAULT_ADMIN_PASSWORD;
    }
  });

  const [currentUserId, setCurrentUserId] = useState(null);
  const [activeTab, setActiveTab] = useState('receive');

  const [inviteCode, setInviteCode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const codeFromUrl = params.get('convite') || params.get('invite') || params.get('code');
      return codeFromUrl ? codeFromUrl.trim().toUpperCase() : '';
    } catch {
      return '';
    }
  });

  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');
  const [authError, setAuthError] = useState('');
  const [pendingGoogleUser, setPendingGoogleUser] = useState(null);
  const [setupTotpInput, setSetupTotpInput] = useState('');
  const [setupTotpError, setSetupTotpError] = useState('');

  const [logoTapCount, setLogoTapCount] = useState(0);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPwdInput, setAdminPwdInput] = useState('');
  const [adminTotpInput, setAdminTotpInput] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');

  const [liveToken, setLiveToken] = useState(() => generateTotpCode(INITIAL_USERS[0].totpSecret));

  // Transferência / Pagamento + Comprovante
  const [recipientInput, setRecipientInput] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferMsg, setTransferMsg] = useState(null);
  const [lastReceipt, setLastReceipt] = useState(null);

  // Filtros do Extrato por usuário
  const [periodFilter, setPeriodFilter] = useState('30');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('zixy_users_v1', JSON.stringify(users));
      localStorage.setItem('zixy_invites_v1', JSON.stringify(invites));
      localStorage.setItem('zixy_tx_v1', JSON.stringify(transactions));
      localStorage.setItem('zixy_treasury_v1', String(treasuryBalance));
    } catch {
      // ignora restrições de armazenamento
    }
  }, [users, invites, transactions, treasuryBalance]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  const adminUser = useMemo(
    () => users.find((u) => u.role === 'admin') || INITIAL_USERS[0],
    [users]
  );

  useEffect(() => {
    const targetSecret =
      pendingGoogleUser?.totpSecret || currentUser?.totpSecret || adminUser.totpSecret;
    setLiveToken(generateTotpCode(targetSecret));
    const timer = setInterval(() => {
      setLiveToken(generateTotpCode(targetSecret));
    }, 5000);
    return () => clearInterval(timer);
  }, [pendingGoogleUser, currentUser, adminUser]);

  const otherUsers = useMemo(
    () => users.filter((u) => u.id !== currentUserId),
    [users, currentUserId]
  );

  const resolveRecipient = (rawValue, selectedId) => {
    if (selectedId) {
      return users.find((u) => u.id === selectedId) || null;
    }
    const trimmed = (rawValue || '').trim();
    if (!trimmed) return null;

    if (trimmed.toUpperCase().startsWith('ZIXY:')) {
      const parts = trimmed.split(':');
      const idPart = (parts[1] || '').trim().toLowerCase();
      const emailPart = (parts[2] || '').trim().toLowerCase();
      return (
        users.find(
          (u) =>
            u.id.toLowerCase() === idPart ||
            (emailPart && u.email.toLowerCase() === emailPart)
        ) || null
      );
    }

    const lower = trimmed.toLowerCase();
    return (
      users.find(
        (u) => u.id.toLowerCase() === lower || u.email.toLowerCase() === lower
      ) || null
    );
  };

  const handleRecipientTextChange = (val) => {
    setRecipientInput(val);
    const found = resolveRecipient(val, '');
    setRecipientId(found ? found.id : '');
  };

  const handleRecipientSelect = (id) => {
    setRecipientId(id);
    const found = users.find((u) => u.id === id);
    if (found) {
      setRecipientInput(`ZIXY:${found.id}:${found.email}`);
    } else {
      setRecipientInput('');
    }
  };

  const previewAmount = useMemo(() => {
    const num = parseFloat(transferAmount);
    return Number.isNaN(num) || num <= 0 ? 0 : num;
  }, [transferAmount]);

  const previewFee = useMemo(() => Number((previewAmount * FEE_RATE).toFixed(4)), [previewAmount]);
  const previewNet = useMemo(
    () => Number((previewAmount - previewFee).toFixed(4)),
    [previewAmount, previewFee]
  );

  const userStatementTransactions = useMemo(() => {
    if (!currentUser) return [];
    const mine = transactions.filter(
      (tx) => tx.fromId === currentUser.id || tx.toId === currentUser.id
    );

    const now = Date.now();
    let startMs = null;
    let endMs = null;

    if (periodFilter === '7') {
      startMs = now - 7 * 24 * 60 * 60 * 1000;
    } else if (periodFilter === '30') {
      startMs = now - 30 * 24 * 60 * 60 * 1000;
    } else if (periodFilter === '60') {
      startMs = now - 60 * 24 * 60 * 60 * 1000;
    } else if (periodFilter === 'custom') {
      if (customStartDate) {
        startMs = new Date(`${customStartDate}T00:00:00`).getTime();
      }
      if (customEndDate) {
        endMs = new Date(`${customEndDate}T23:59:59`).getTime();
      }
    }

    return mine.filter((tx) => {
      const ts = parseTxTimestamp(tx);
      if (startMs && !Number.isNaN(startMs) && ts < startMs) return false;
      if (endMs && !Number.isNaN(endMs) && ts > endMs) return false;
      return true;
    });
  }, [currentUser, transactions, periodFilter, customStartDate, customEndDate]);

  const handleLogoTap = () => {
    const nextCount = logoTapCount + 1;
    if (nextCount >= 3) {
      setLogoTapCount(0);
      setAdminPwdInput('');
      setAdminTotpInput('');
      setAdminLoginError('');
      setShowAdminModal(true);
    } else {
      setLogoTapCount(nextCount);
      setTimeout(() => {
        setLogoTapCount((prev) => (prev === nextCount ? 0 : prev));
      }, 900);
    }
  };

  const handleQuickDemoLogin = (userId) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    setAuthError('');
    setPendingGoogleUser(null);
    setCurrentUserId(target.id);
    setActiveTab('receive');
  };

  const handleInviteGoogleLogin = (e) => {
    e.preventDefault();
    setAuthError('');

    const normalizedCode = inviteCode.trim().toUpperCase();
    const normalizedEmail = googleEmail.trim().toLowerCase();
    const normalizedName = googleName.trim();

    if (!normalizedCode) {
      setAuthError('Informe o código de convite exclusivo do grupo.');
      return;
    }
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setAuthError('Informe um e-mail válido para continuar.');
      return;
    }

    const existingUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (existingUser) {
      if (!existingUser.totpEnabled) {
        setPendingGoogleUser(existingUser);
      } else {
        setCurrentUserId(existingUser.id);
        setActiveTab('receive');
      }
      return;
    }

    const invite = invites.find((inv) => inv.code.toUpperCase() === normalizedCode);
    if (!invite) {
      setAuthError('Código de convite inválido.');
      return;
    }
    if (invite.usedBy && invite.usedBy.toLowerCase() !== normalizedEmail) {
      setAuthError(`Este convite (${invite.code}) já foi utilizado por ${invite.usedBy}.`);
      return;
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      name: normalizedName || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      role: 'user',
      balance: 0,
      totpSecret: generateBase32Secret(),
      totpEnabled: false,
      invitedBy: invite.code,
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    setUsers((prev) => [...prev, newUser]);
    setInvites((prev) =>
      prev.map((inv) =>
        inv.code === invite.code ? { ...inv, usedBy: normalizedEmail } : inv
      )
    );
    setPendingGoogleUser(newUser);
    setSetupTotpInput('');
    setSetupTotpError('');
  };

  const handleConfirmTotpSetup = (e) => {
    e.preventDefault();
    if (!pendingGoogleUser) return;
    if (!verifyTotpCode(pendingGoogleUser.totpSecret, setupTotpInput)) {
      setSetupTotpError('Código de 6 dígitos inválido.');
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === pendingGoogleUser.id ? { ...u, totpEnabled: true } : u))
    );
    setCurrentUserId(pendingGoogleUser.id);
    setPendingGoogleUser(null);
    setSetupTotpInput('');
    setSetupTotpError('');
    setActiveTab('receive');
  };

  const handleAdminUnlock = (e) => {
    e.preventDefault();
    setAdminLoginError('');

    if (adminPwdInput !== adminPassword) {
      setAdminLoginError('Senha de Administrador incorreta.');
      return;
    }
    if (!verifyTotpCode(adminUser.totpSecret, adminTotpInput)) {
      setAdminLoginError('Código 2FA do Google Authenticator inválido.');
      return;
    }

    setShowAdminModal(false);
    setCurrentUserId(adminUser.id);
    setActiveTab('transfer');
  };

  const handleInternalTransfer = (e) => {
    e.preventDefault();
    setTransferMsg(null);

    if (!currentUser) return;
    const recipient = resolveRecipient(recipientInput, recipientId);
    const amountNum = parseFloat(transferAmount);

    if (!recipient) {
      setTransferMsg({
        type: 'error',
        text: 'Destinatário não encontrado. Cole a linha digitável (ZIXY:id:email) ou escolha na lista.',
      });
      return;
    }
    if (recipient.id === currentUser.id) {
      setTransferMsg({
        type: 'error',
        text: 'Escolha outra conta para receber a transferência.',
      });
      return;
    }
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      setTransferMsg({ type: 'error', text: 'Digite o valor a pagar/transferir em USDT.' });
      return;
    }
    if (amountNum > currentUser.balance) {
      setTransferMsg({ type: 'error', text: 'Saldo insuficiente para este envio.' });
      return;
    }

    const fee = Number((amountNum * FEE_RATE).toFixed(4));
    const netAmount = Number((amountNum - fee).toFixed(4));
    const nowMs = Date.now();
    const formattedDate = new Date(nowMs).toLocaleString('pt-BR').slice(0, 16);
    const txId = `tx-${nowMs}`;

    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === currentUser.id) {
          return { ...u, balance: Number((u.balance - amountNum).toFixed(4)) };
        }
        if (u.id === recipient.id) {
          return { ...u, balance: Number((u.balance + netAmount).toFixed(4)) };
        }
        return u;
      })
    );

    setTreasuryBalance((prev) => Number((prev + fee).toFixed(4)));

    const newTx = {
      id: txId,
      type: 'internal_transfer',
      fromId: currentUser.id,
      fromName: currentUser.name,
      fromEmail: currentUser.email,
      toId: recipient.id,
      toName: recipient.name,
      toEmail: recipient.email,
      amount: amountNum,
      fee,
      netAmount,
      note: transferNote.trim() || `Transferência interna ${BRAND_NAME}`,
      createdAt: formattedDate,
      timestamp: nowMs,
      status: 'completed',
    };

    setTransactions((prev) => [newTx, ...prev]);
    setLastReceipt(newTx);
    setTransferAmount('');
    setTransferNote('');
    setTransferMsg({
      type: 'success',
      text: `Enviado ${netAmount.toFixed(2)} USDT líquidos para ${recipient.name} (taxa 0,5%: ${fee.toFixed(2)} USDT).`,
    });
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setPendingGoogleUser(null);
    setLastReceipt(null);
    setActiveTab('receive');
  };

  if (pendingGoogleUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-white">Ativar Google Authenticator</h1>
                <p className="text-xs text-slate-400">{pendingGoogleUser.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-slate-800"
            >
              Sair
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Chave secreta 2FA (TOTP)
            </p>
            <div className="flex items-center justify-between gap-2">
              <code className="text-sm font-mono text-emerald-400 tracking-widest">
                {pendingGoogleUser.totpSecret}
              </code>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(pendingGoogleUser.totpSecret)}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> Copiar
              </button>
            </div>
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">Código 2FA atual:</span>
              <button
                type="button"
                onClick={() => setSetupTotpInput(liveToken)}
                className="font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/30"
              >
                Usar {liveToken}
              </button>
            </div>
          </div>

          <form onSubmit={handleConfirmTotpSetup} className="space-y-4">
            <input
              type="text"
              maxLength={6}
              value={setupTotpInput}
              onChange={(e) => setSetupTotpInput(e.target.value)}
              placeholder="000000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-center font-mono text-lg tracking-[0.35em] text-white"
            />
            {setupTotpError && <p className="text-xs text-rose-400">{setupTotpError}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm"
            >
              Confirmar 2FA e Entrar
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6">
        <div className="max-w-md w-full mx-auto my-auto space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <MascotBadge onClick={handleLogoTap} size="lg" />
              <div>
                <h1 className="text-xl font-extrabold text-amber-400 flex items-center gap-1.5">
                  {BRAND_NAME}
                  <Sparkles className="w-4 h-4 text-amber-300" />
                </h1>
                <p className="text-xs text-slate-400">Cofre de USDT, taxas 0,5% &amp; extrato</p>
              </div>
            </div>

            <a
              href={buildWhatsAppUrl(`Olá! Vim do app ${BRAND_NAME}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-400" />
              Acesso via Convite
            </h2>

            <form onSubmit={handleInviteGoogleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Código de Convite
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Ex: CHUPALULA"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono uppercase text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Seu Nome</label>
                <input
                  type="text"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">E-mail</label>
                <input
                  type="email"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="voce@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
              </div>

              {authError && (
                <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                Validar Convite e Entrar
              </button>
            </form>

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-[11px] text-slate-400 font-medium">Acesso rápido:</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('usr-lucas')}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 truncate"
                >
                  Entrar como Lucas
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('usr-mariana')}
                  className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 truncate"
                >
                  Entrar como Mariana
                </button>
              </div>
            </div>
          </div>
        </div>

        {showAdminModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">Acesso da Tesouraria (Admin)</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdminModal(false)}
                  className="text-slate-400 hover:text-white text-xs"
                >
                  Fechar
                </button>
              </div>

              <form onSubmit={handleAdminUnlock} className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Senha de Admin</label>
                  <input
                    type="password"
                    value={adminPwdInput}
                    onChange={(e) => setAdminPwdInput(e.target.value)}
                    placeholder="••••"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-300">Código 2FA</span>
                    <button
                      type="button"
                      onClick={() => setAdminTotpInput(liveToken)}
                      className="text-emerald-400 hover:underline font-mono"
                    >
                      Usar {liveToken}
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    value={adminTotpInput}
                    onChange={(e) => setAdminTotpInput(e.target.value)}
                    placeholder="000000"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono tracking-widest text-center text-white"
                  />
                </div>

                {adminLoginError && <p className="text-xs text-rose-400">{adminLoginError}</p>}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                >
                  Desbloquear Painel Admin
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  const userCode = `ZIXY:${currentUser.id}:${currentUser.email}`;
  const matrix = Array.from({ length: 11 }, (_, r) =>
    Array.from({ length: 11 }, (_, c) => {
      const seed = userCode.charCodeAt((r * 11 + c) % userCode.length) + r * 7 + c * 13;
      const isCorner = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
      if (isCorner) {
        const border =
          r === 0 || r === 2 || r === 7 || r === 10 || c === 0 || c === 2 || c === 7 || c === 10;
        const center = (r === 1 && c === 1) || (r === 1 && c === 9) || (r === 9 && c === 1);
        return border || center;
      }
      return seed % 2 === 0;
    })
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24">
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800/80 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <MascotBadge onClick={handleLogoTap} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-amber-400 truncate">{BRAND_NAME}</span>
                <span className="text-xs text-slate-300 truncate">· {currentUser.name}</span>
                {currentUser.role === 'admin' && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={buildWhatsAppUrl(
                `Olá! Sou ${currentUser.name} (${currentUser.email}) no ${BRAND_NAME}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-5">
        {/* Saldo */}
        <section className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="flex items-center gap-1.5 font-medium">
              <Wallet className="w-4 h-4 text-amber-400" />
              Cofre Disponível — {BRAND_NAME}
            </span>
            <span className="font-mono text-[11px] bg-slate-800/80 px-2 py-0.5 rounded-md text-slate-300">
              Taxa interna: 0.5%
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              {currentUser.balance.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            <span className="text-sm font-bold text-amber-400">USDT</span>
          </div>

          {currentUser.role === 'admin' && (
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-amber-400" />
                Saldo acumulado na Tesouraria (taxas 0.5%):
              </span>
              <span className="font-mono font-bold text-amber-400">
                {treasuryBalance.toFixed(2)} USDT
              </span>
            </div>
          )}
        </section>

        {/* Botões principais */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('receive')}
            className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition ${
              activeTab === 'receive'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Receber
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pay')}
            className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition ${
              activeTab === 'pay'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Pagar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('transfer')}
            className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition ${
              activeTab === 'transfer'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800'
            }`}
          >
            Transferir
          </button>
        </div>

        {/* Receber */}
        {activeTab === 'receive' && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Receber — QR Code &amp; Linha Digitável
              </span>
              <span className="text-[11px] font-mono text-slate-400">ID: {currentUser.id}</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="bg-white p-2.5 rounded-xl shrink-0">
                <div className="grid grid-cols-11 gap-0.5 w-28 h-28">
                  {matrix.flat().map((filled, idx) => (
                    <span
                      key={idx}
                      className={`block w-full h-full ${filled ? 'bg-slate-950' : 'bg-white'}`}
                    />
                  ))}
                </div>
              </div>
              <div className="flex-1 w-full space-y-2">
                <label className="block text-xs text-slate-400">
                  Linha digitável do seu endereço único
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={userCode}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(userCode)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white shrink-0"
                  >
                    Copiar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Pagar / Transferir + Valor + Comprovante */}
        {(activeTab === 'pay' || activeTab === 'transfer') && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {activeTab === 'pay'
                  ? 'Pagar com Código / Linha Digitável (Taxa 0.5%)'
                  : 'Transferir Saldo (Taxa 0.5%)'}
              </span>
              <span className="text-[11px] font-mono text-slate-400">ID: {currentUser.id}</span>
            </div>

            <form onSubmit={handleInternalTransfer} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Linha digitável, e-mail ou ID do destinatário
                </label>
                <input
                  type="text"
                  value={recipientInput}
                  onChange={(e) => handleRecipientTextChange(e.target.value)}
                  placeholder="Ex.: ZIXY:usr-1796437047625:starvenda10@gmail.com"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 focus:outline-none rounded-xl px-3 py-2.5 text-xs font-mono text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Ou escolha o destinatário
                </label>
                <select
                  value={recipientId}
                  onChange={(e) => handleRecipientSelect(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 focus:outline-none rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="">Selecione...</option>
                  {otherUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email}) — {u.id}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Valor a pagar / transferir (USDT)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  placeholder="Ex.: 100"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 focus:outline-none rounded-xl px-3 py-2.5 text-sm font-mono text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Descrição (opcional)
                </label>
                <input
                  type="text"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Ex.: Pagamento / envio para amigo"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 focus:outline-none rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              {previewAmount > 0 && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span>Valor informado:</span>
                    <span className="font-mono text-white">{previewAmount.toFixed(2)} USDT</span>
                  </div>
                  <div className="flex justify-between text-amber-400">
                    <span>Taxa da Tesouraria (0,5%):</span>
                    <span className="font-mono">-{previewFee.toFixed(2)} USDT</span>
                  </div>
                  <div className="flex justify-between text-emerald-400 font-bold pt-1 border-t border-slate-800">
                    <span>Destinatário recebe:</span>
                    <span className="font-mono">{previewNet.toFixed(2)} USDT</span>
                  </div>
                </div>
              )}

              {transferMsg && (
                <div
                  className={`text-xs rounded-xl p-3 border ${
                    transferMsg.type === 'error'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  }`}
                >
                  {transferMsg.text}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition"
              >
                Confirmar Envio
              </button>
            </form>

            {lastReceipt && (
              <div className="bg-slate-950 border-2 border-dashed border-amber-400/50 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <Receipt className="w-4 h-4" />
                    Comprovante {BRAND_NAME} (Print)
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">{lastReceipt.id}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block">Data / Hora</span>
                    <span className="font-mono text-white">{lastReceipt.createdAt}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Status</span>
                    <span className="font-bold text-emerald-400">Concluído</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">De</span>
                    <span className="text-white font-medium">{lastReceipt.fromName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Para</span>
                    <span className="text-white font-medium">{lastReceipt.toName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Valor enviado</span>
                    <span className="font-mono text-white">
                      {Number(lastReceipt.amount).toFixed(2)} USDT
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Taxa (0,5%)</span>
                    <span className="font-mono text-amber-400">
                      {Number(lastReceipt.fee).toFixed(2)} USDT
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold">Valor líquido recebido:</span>
                  <span className="font-mono font-black text-sm text-emerald-400">
                    {Number(lastReceipt.netAmount).toFixed(2)} USDT
                  </span>
                </div>

                <a
                  href={buildWhatsAppUrl(
                    `Comprovante ${BRAND_NAME} (${lastReceipt.id}) - ${lastReceipt.createdAt}: ${Number(
                      lastReceipt.amount
                    ).toFixed(2)} USDT de ${lastReceipt.fromName} para ${lastReceipt.toName} (líquido: ${Number(
                      lastReceipt.netAmount
                    ).toFixed(2)} USDT).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar Comprovante no WhatsApp
                </a>
              </div>
            )}
          </div>
        )}

        {/* Extrato do Usuário */}
        <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <History className="w-4 h-4 text-amber-400" />
              Extrato de Transações
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {[
                { key: '7', label: '7 dias' },
                { key: '30', label: '30 dias' },
                { key: '60', label: '60 dias' },
                { key: 'custom', label: 'Personalizado' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPeriodFilter(opt.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    periodFilter === opt.key
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {periodFilter === 'custom' && (
            <div className="grid grid-cols-2 gap-2 bg-slate-950 border border-slate-800 rounded-xl p-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Data inicial
                </label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Data final
                </label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          )}

          {userStatementTransactions.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">
              Nenhuma transação encontrada neste período.
            </p>
          ) : (
            <div className="space-y-2">
              {userStatementTransactions.map((tx) => {
                const isSent = tx.fromId === currentUser.id;
                const displayVal = isSent
                  ? Number(tx.amount).toFixed(2)
                  : Number(tx.netAmount ?? tx.amount).toFixed(2);
                return (
                  <div
                    key={tx.id}
                    className="bg-slate-950 border border-slate-800/90 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold ${
                            isSent ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {isSent ? 'Enviado' : 'Recebido'}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">{tx.createdAt}</span>
                      </div>
                      <p className="text-slate-300 truncate">
                        {isSent ? `Para: ${tx.toName}` : `De: ${tx.fromName}`} — {tx.note}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        ID: {tx.id} · Taxa: {Number(tx.fee || 0).toFixed(2)} USDT
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`font-mono font-bold text-sm ${
                          isSent ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {isSent ? '-' : '+'}
                        {displayVal} USDT
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
