import React, { useState, useMemo, useEffect } from 'react';
import {
  Wallet,
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  ShieldCheck,
  KeyRound,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  UserPlus,
  LogOut,
  AlertTriangle,
  QrCode,
  Sparkles,
  Share2,
  RefreshCw,
  ExternalLink,
  Smartphone,
  ShieldAlert,
  Coins
} from 'lucide-react';

const DEFAULT_ADMIN_PASSWORD = '2026';
const FEE_RATE = 0.005; // 0.5% para a Tesouraria

const INITIAL_USERS = [
  {
    id: 'usr-admin',
    name: 'Administrador Zixy',
    email: 'admin@zixy.app',
    role: 'admin',
    balance: 1122500.00,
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
    balance: 480.00,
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
    balance: 315.50,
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
    fromName: 'Administrador Zixy',
    toId: 'usr-lucas',
    toName: 'Lucas Silva',
    amount: 500.00,
    fee: 2.50,
    netAmount: 497.50,
    note: 'Liquidação interna inicial',
    createdAt: '2026-02-01 14:20',
    status: 'completed',
  },
  {
    id: 'tx-102',
    type: 'internal_transfer',
    fromId: 'usr-lucas',
    fromName: 'Lucas Silva',
    toId: 'usr-mariana',
    toName: 'Mariana Costa',
    amount: 100.00,
    fee: 0.50,
    netAmount: 99.50,
    note: 'Divisão de despesa',
    createdAt: '2026-02-02 18:05',
    status: 'completed',
  },
];

const INITIAL_WITHDRAWALS = [
  {
    id: 'wd-201',
    userId: 'usr-mariana',
    userName: 'Mariana Costa',
    userEmail: 'mariana.costa@gmail.com',
    amount: 120.00,
    network: 'TRC20',
    address: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
    status: 'pending',
    txid: '',
    createdAt: '2026-02-03 10:15',
  },
];

function generateRandomCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `ZIXY-${num}`;
}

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

  const [withdrawals, setWithdrawals] = useState(() => {
    try {
      const saved = localStorage.getItem('zixy_wd_v1');
      return saved ? JSON.parse(saved) : INITIAL_WITHDRAWALS;
    } catch {
      return INITIAL_WITHDRAWALS;
    }
  });

  const [treasuryBalance, setTreasuryBalance] = useState(() => {
    try {
      const saved = localStorage.getItem('zixy_treasury_v1');
      return saved ? parseFloat(saved) : 3.00;
    } catch {
      return 3.00;
    }
  });

  const [adminPassword, setAdminPassword] = useState(() => {
    try {
      return localStorage.getItem('zixy_admin_pwd_v1') || DEFAULT_ADMIN_PASSWORD;
    } catch {
      return DEFAULT_ADMIN_PASSWORD;
    }
  });

  const [currentUserId, setCurrentUserId] = useState(null);
  const [activeTab, setActiveTab] = useState('wallet');

  // Deep-link ?convite=CODIGO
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

  // Portal Admin oculto (3 toques no logo Z)
  const [logoTapCount, setLogoTapCount] = useState(0);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPwdInput, setAdminPwdInput] = useState('');
  const [adminTotpInput, setAdminTotpInput] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');

  // Live 2FA helper token
  const [liveToken, setLiveToken] = useState(() => generateTotpCode(INITIAL_USERS[0].totpSecret));

  // Transferência interna
  const [recipientId, setRecipientId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferMsg, setTransferMsg] = useState(null);

  // Saque TRC20
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawTotp, setWithdrawTotp] = useState('');
  const [withdrawMsg, setWithdrawMsg] = useState(null);

  // Tesouraria / Admin
  const [newInviteEmail, setNewInviteEmail] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [creditUserId, setCreditUserId] = useState('');
  const [creditAmount, setCreditAmount] = useState('');
  const [creditTotp, setCreditTotp] = useState('');
  const [creditMsg, setCreditMsg] = useState(null);
  const [txidInputs, setTxidInputs] = useState({});
  const [actionTotpInputs, setActionTotpInputs] = useState({});
  const [adminActionMsg, setAdminActionMsg] = useState(null);

  // Trocar senha do Admin
  const [currentPwdField, setCurrentPwdField] = useState('');
  const [newPwdField, setNewPwdField] = useState('');
  const [confirmPwdField, setConfirmPwdField] = useState('');
  const [pwdChangeMsg, setPwdChangeMsg] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('zixy_users_v1', JSON.stringify(users));
      localStorage.setItem('zixy_invites_v1', JSON.stringify(invites));
      localStorage.setItem('zixy_tx_v1', JSON.stringify(transactions));
      localStorage.setItem('zixy_wd_v1', JSON.stringify(withdrawals));
      localStorage.setItem('zixy_treasury_v1', String(treasuryBalance));
      localStorage.setItem('zixy_admin_pwd_v1', adminPassword);
    } catch {
      // ignora restrições de armazenamento
    }
  }, [users, invites, transactions, withdrawals, treasuryBalance, adminPassword]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  const adminUser = useMemo(
    () => users.find((u) => u.role === 'admin') || INITIAL_USERS[0],
    [users]
  );

  useEffect(() => {
    const targetSecret = pendingGoogleUser?.totpSecret || currentUser?.totpSecret || adminUser.totpSecret;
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
    setActiveTab('wallet');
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
      setAuthError('Informe um e-mail Google válido para continuar.');
      return;
    }

    const existingUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (existingUser) {
      if (!existingUser.totpEnabled) {
        setPendingGoogleUser(existingUser);
      } else {
        setCurrentUserId(existingUser.id);
        setActiveTab('wallet');
      }
      return;
    }

    const invite = invites.find((inv) => inv.code.toUpperCase() === normalizedCode);
    if (!invite) {
      setAuthError('Código de convite inválido. Peça um convite ativo ao Administrador.');
      return;
    }
    if (invite.usedBy && invite.usedBy.toLowerCase() !== normalizedEmail) {
      setAuthError(`Este convite (${invite.code}) já foi utilizado por ${invite.usedBy}.`);
      return;
    }
    if (invite.email && invite.email.trim().toLowerCase() !== normalizedEmail) {
      setAuthError(`Este convite é exclusivo para ${invite.email}.`);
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
      setSetupTotpError('Código de 6 dígitos inválido. Toque em "Usar código" ou confira seu autenticador.');
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === pendingGoogleUser.id ? { ...u, totpEnabled: true } : u))
    );
    setCurrentUserId(pendingGoogleUser.id);
    setPendingGoogleUser(null);
    setSetupTotpInput('');
    setSetupTotpError('');
    setActiveTab('wallet');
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
    setActiveTab('treasury');
  };

  const handleInternalTransfer = (e) => {
    e.preventDefault();
    setTransferMsg(null);

    const amountNum = parseFloat(transferAmount);
    if (!currentUser) return;
    if (!recipientId) {
      setTransferMsg({ type: 'error', text: 'Selecione o destinatário do grupo.' });
      return;
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      setTransferMsg({ type: 'error', text: 'Digite um valor válido em USDT.' });
      return;
    }
    if (amountNum > currentUser.balance) {
      setTransferMsg({ type: 'error', text: 'Saldo insuficiente para realizar esta transferência.' });
      return;
    }

    const recipient = users.find((u) => u.id === recipientId);
    if (!recipient) return;

    const fee = Number((amountNum * FEE_RATE).toFixed(4));
    const netAmount = Number((amountNum - fee).toFixed(4));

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
      id: `tx-${Date.now()}`,
      type: 'internal_transfer',
      fromId: currentUser.id,
      fromName: currentUser.name,
      toId: recipient.id,
      toName: recipient.name,
      amount: amountNum,
      fee,
      netAmount,
      note: transferNote.trim() || 'Transferência interna Zixy',
      createdAt: new Date().toLocaleString('pt-BR').slice(0, 16),
      status: 'completed',
    };

    setTransactions((prev) => [newTx, ...prev]);
    setTransferAmount('');
    setTransferNote('');
    setTransferMsg({
      type: 'success',
      text: `Enviado ${netAmount.toFixed(2)} USDT para ${recipient.name} (taxa de ${fee.toFixed(2)} USDT à Tesouraria).`,
    });
  };

  const handleRequestWithdrawal = (e) => {
    e.preventDefault();
    setWithdrawMsg(null);
    if (!currentUser) return;

    const amountNum = parseFloat(withdrawAmount);
    const cleanAddr = withdrawAddress.trim();

    if (isNaN(amountNum) || amountNum <= 0) {
      setWithdrawMsg({ type: 'error', text: 'Informe um valor de saque válido em USDT.' });
      return;
    }
    if (amountNum > currentUser.balance) {
      setWithdrawMsg({ type: 'error', text: 'Saldo insuficiente para o saque TRC20.' });
      return;
    }
    if (!cleanAddr.startsWith('T') || cleanAddr.length < 26) {
      setWithdrawMsg({ type: 'error', text: 'Informe um endereço TRC20 válido (começa com T).' });
      return;
    }
    if (!verifyTotpCode(currentUser.totpSecret, withdrawTotp)) {
      setWithdrawMsg({ type: 'error', text: 'Código 2FA (Google Authenticator) inválido.' });
      return;
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? { ...u, balance: Number((u.balance - amountNum).toFixed(4)) }
          : u
      )
    );

    const newWd = {
      id: `wd-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      userEmail: currentUser.email,
      amount: amountNum,
      network: 'TRC20',
      address: cleanAddr,
      status: 'pending',
      txid: '',
      createdAt: new Date().toLocaleString('pt-BR').slice(0, 16),
    };

    setWithdrawals((prev) => [newWd, ...prev]);
    setWithdrawAmount('');
    setWithdrawAddress('');
    setWithdrawTotp('');
    setWithdrawMsg({
      type: 'success',
      text: 'Solicitação de saque TRC20 enviada para aprovação manual da Tesouraria.',
    });
  };

  const buildInviteLink = (code) => {
    try {
      const origin = window.location.origin && window.location.origin !== 'null'
        ? window.location.origin
        : 'https://zixy-usdt.vercel.app';
      return `${origin}/?convite=${encodeURIComponent(code)}`;
    } catch {
      return `https://zixy-usdt.vercel.app/?convite=${encodeURIComponent(code)}`;
    }
  };

  const handleCopyInviteLink = (code) => {
    const link = buildInviteLink(code);
    navigator.clipboard?.writeText(link).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const handleGenerateInvite = (e) => {
    e.preventDefault();
    let code = generateRandomCode();
    while (invites.some((i) => i.code === code)) {
      code = generateRandomCode();
    }
    const created = {
      code,
      email: newInviteEmail.trim().toLowerCase(),
      usedBy: null,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setInvites((prev) => [created, ...prev]);
    setNewInviteEmail('');
    handleCopyInviteLink(code);
  };

  const handleManualCredit = (e) => {
    e.preventDefault();
    setCreditMsg(null);

    const amountNum = parseFloat(creditAmount);
    if (!creditUserId) {
      setCreditMsg({ type: 'error', text: 'Selecione o membro para creditar saldo.' });
      return;
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      setCreditMsg({ type: 'error', text: 'Digite um valor positivo em USDT.' });
      return;
    }
    if (!verifyTotpCode(adminUser.totpSecret, creditTotp)) {
      setCreditMsg({ type: 'error', text: 'Código 2FA do Administrador inválido.' });
      return;
    }

    const target = users.find((u) => u.id === creditUserId);
    if (!target) return;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === target.id
          ? { ...u, balance: Number((u.balance + amountNum).toFixed(4)) }
          : u
      )
    );

    setTransactions((prev) => [
      {
        id: `tx-${Date.now()}`,
        type: 'admin_credit',
        fromId: adminUser.id,
        fromName: 'Tesouraria Zixy',
        toId: target.id,
        toName: target.name,
        amount: amountNum,
        fee: 0,
        netAmount: amountNum,
        note: 'Crédito manual pela Tesouraria',
        createdAt: new Date().toLocaleString('pt-BR').slice(0, 16),
        status: 'completed',
      },
      ...prev,
    ]);

    setCreditAmount('');
    setCreditTotp('');
    setCreditMsg({
      type: 'success',
      text: `Creditado +${amountNum.toFixed(2)} USDT para ${target.name}.`,
    });
  };

  const handleApproveWithdrawal = (wdId) => {
    setAdminActionMsg(null);
    const totpToken = actionTotpInputs[wdId] || '';
    const txidVal = (txidInputs[wdId] || '').trim();

    if (!verifyTotpCode(adminUser.totpSecret, totpToken)) {
      setAdminActionMsg({ type: 'error', text: 'Informe um código 2FA válido para aprovar o saque.' });
      return;
    }
    if (!txidVal) {
      setAdminActionMsg({ type: 'error', text: 'Informe o TXID da transação TRC20 antes de aprovar.' });
      return;
    }

    setWithdrawals((prev) =>
      prev.map((w) =>
        w.id === wdId ? { ...w, status: 'approved', txid: txidVal } : w
      )
    );
    setAdminActionMsg({ type: 'success', text: `Saque ${wdId} aprovado e TXID registrado.` });
  };

  const handleRejectWithdrawal = (wdId) => {
    setAdminActionMsg(null);
    const totpToken = actionTotpInputs[wdId] || '';
    if (!verifyTotpCode(adminUser.totpSecret, totpToken)) {
      setAdminActionMsg({ type: 'error', text: 'Informe um código 2FA válido para rejeitar o saque.' });
      return;
    }

    const targetWd = withdrawals.find((w) => w.id === wdId);
    if (!targetWd || targetWd.status !== 'pending') return;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === targetWd.userId
          ? { ...u, balance: Number((u.balance + targetWd.amount).toFixed(4)) }
          : u
      )
    );
    setWithdrawals((prev) =>
      prev.map((w) => (w.id === wdId ? { ...w, status: 'rejected' } : w))
    );
    setAdminActionMsg({
      type: 'success',
      text: `Saque ${wdId} rejeitado e ${targetWd.amount.toFixed(2)} USDT devolvidos ao saldo.`,
    });
  };

  const handleChangeAdminPassword = (e) => {
    e.preventDefault();
    setPwdChangeMsg(null);

    if (currentPwdField !== adminPassword) {
      setPwdChangeMsg({ type: 'error', text: 'Senha atual incorreta.' });
      return;
    }
    if (newPwdField.length < 4) {
      setPwdChangeMsg({ type: 'error', text: 'A nova senha deve ter pelo menos 4 caracteres.' });
      return;
    }
    if (newPwdField !== confirmPwdField) {
      setPwdChangeMsg({ type: 'error', text: 'A confirmação da nova senha não confere.' });
      return;
    }

    setAdminPassword(newPwdField);
    setCurrentPwdField('');
    setNewPwdField('');
    setConfirmPwdField('');
    setPwdChangeMsg({ type: 'success', text: 'Senha de Administrador atualizada com sucesso!' });
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setPendingGoogleUser(null);
    setActiveTab('wallet');
  };

  // Tela de ativação obrigatória do Google Authenticator para novo convidado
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
              <span className="text-slate-400">Código 2FA atual do dispositivo:</span>
              <button
                type="button"
                onClick={() => setSetupTotpInput(liveToken)}
                className="font-mono font-bold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/30"
              >
                Usar {liveToken}
              </button>
            </div>
          </div>

          <form onSubmit={handleConfirmTotpSetup} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Código de 6 dígitos do Authenticator
              </label>
              <input
                type="text"
                maxLength={6}
                value={setupTotpInput}
                onChange={(e) => setSetupTotpInput(e.target.value)}
                placeholder="000000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none text-center font-mono text-lg tracking-[0.35em] text-white"
              />
            </div>

            {setupTotpError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                {setupTotpError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
            >
              Confirmar 2FA e Entrar
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Tela de Login por Convite / Google OAuth + Acesso Oculto Admin (3 toques no Z)
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6">
        <div className="max-w-md w-full mx-auto my-auto space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleLogoTap}
                title="Zixy USDT"
                className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 font-black text-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20 active:scale-95 transition select-none"
              >
                Z
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-extrabold tracking-tight text-white">Zixy USDT</h1>
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Grupo Privado
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Transferências internas USDT &amp; saques TRC20
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                Acesso via Convite &amp; Conta Google
              </h2>
              <p className="text-xs text-slate-400">
                Entrada restrita a convidados aprovados pela Tesouraria.
              </p>
            </div>

            <form onSubmit={handleInviteGoogleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Código de Convite
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Ex: "
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none text-sm font-mono uppercase text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Seu Nome
                </label>
                <input
                  type="text"
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  E-mail Google
                </label>
                <input
                  type="email"
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  placeholder="voce@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-emerald-500 focus:outline-none text-sm text-white"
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
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                <ShieldCheck className="w-4 h-4" />
                Validar Convite e Entrar com Google
              </button>
            </form>

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-[11px] text-slate-400 font-medium">Acesso rápido de teste (Membros):</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('usr-lucas')}
                  className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition text-left truncate"
                >
                  Entrar como Lucas
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('usr-mariana')}
                  className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition text-left truncate"
                >
                  Entrar como Mariana
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Oculto de Administrador */}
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
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-300">Código Google Authenticator</span>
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
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm font-mono tracking-widest text-center text-white"
                  />
                </div>

                {adminLoginError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2">
                    {adminLoginError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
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

  // Interface Principal Logada
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800/80 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleLogoTap}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 font-black text-lg flex items-center justify-center shrink-0"
            >
              Z
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-white truncate">{currentUser.name}</span>
                {currentUser.role === 'admin' && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 transition shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-5">
        {/* Cartão de Saldo */}
        <section className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="flex items-center gap-1.5 font-medium">
              <Wallet className="w-4 h-4 text-emerald-400" />
              Saldo Disponível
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
            <span className="text-sm font-bold text-emerald-400">USDT</span>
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

  ({/* Aba 1: Carteira */})
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('receive')}
              className={`py-2.5 px-3 rounded-xl font-bold text-xs border transition ${
                activeTab === 'receive'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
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
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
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
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800'
              }`}
            >
              Transferir
            </button>
          </div>

          {(() => {
            const userCode = `ZIXY:${currentUser.id}:${currentUser.email}`;
            const matrix = Array.from({ length: 11 }, (_, r) =>
              Array.from({ length: 11 }, (_, c) => {
                const seed = userCode.charCodeAt((r * 11 + c) % userCode.length) + r * 7 + c * 13;
                const isCorner = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
                if (isCorner) {
                  const border = r === 0 || r === 2 || r === 7 || r === 10 || c === 0 || c === 2 || c === 7 || c === 10;
                  const center = (r === 1 && c === 1) || (r === 1 && c === 9) || (r === 9 && c === 1);
                  return border || center;
                }
                return seed % 2 === 0;
              })
            );

            return (
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    {activeTab === 'pay' ? 'Pagar com Código / Linha Digitável' : activeTab === 'transfer' ? 'Transferir Saldo (Taxa 0.5%)' : 'Receber — QR Code & Linha Digitável'}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">ID: {currentUser.id}</span>
                </div>

                {(!activeTab || activeTab === 'wallet' || activeTab === 'receive') && (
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
                      <label className="block text-xs text-slate-400">Linha digitável do seu endereço único</label>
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
                )}

                {(activeTab === 'pay' || activeTab === 'transfer') && (
                  <div className="space-y-2">
                    <label className="block text-xs text-slate-400">
                      Cole a linha digitável ou endereço do destinatário
                    </label>
                    <input
                      type="text"
                      placeholder="Ex.: ZIXY:usr-lucas:lucas.silva@gmail.com"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white"
                    />
                  </div>
                )}
              </div>
            );
          })()}
        </div>
</main>
    </div>
  );
}
