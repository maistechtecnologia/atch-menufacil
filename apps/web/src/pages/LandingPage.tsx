import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  ClipboardList,
  Monitor,
  Truck,
  Ticket,
  Heart,
  BarChart3,
  Users,
  Check,
  X,
  Loader2,
  ArrowRight,
  Star,
  Sparkles,
  Share2,
  Smartphone,
  ShoppingBag,
  Download,
  QrCode,
  Flame,
  Pizza,
  Fish,
  Salad,
  Coffee,
  Cake,
  Sandwich,
  IceCream,
  Menu,
  CreditCard,
  Printer,
  MapPin,
  Tags,
  Shield,
  Zap,
  MessageCircle,
  ChevronUp,
  Eye,
  EyeOff,
  CalendarCheck,
  Map,
  TrendingUp,
} from 'lucide-react';
import {
  useCheckSlugAvailabilityQuery,
  useRegisterTenantMutation,
} from '@/api/customerApi';

const GITHUB_REPO = 'alphatechma/menufacil';

interface ReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

function getAssetInfo(assets: ReleaseAsset[]) {
  const result: { platform: string; label: string; icon: string; url: string; size: string }[] = [];

  const windows = assets.find((a) => a.name.endsWith('.exe') && !a.name.includes('.sig'));
  if (windows) result.push({ platform: 'windows', label: 'Windows', icon: '🪟', url: windows.browser_download_url, size: formatSize(windows.size) });

  const mac = assets.find((a) => a.name.endsWith('.dmg'));
  if (mac) result.push({ platform: 'macos', label: 'macOS', icon: '🍎', url: mac.browser_download_url, size: formatSize(mac.size) });

  const linux = assets.find((a) => a.name.endsWith('.AppImage'));
  if (linux) result.push({ platform: 'linux', label: 'Linux', icon: '🐧', url: linux.browser_download_url, size: formatSize(linux.size) });

  const deb = assets.find((a) => a.name.endsWith('.deb'));
  if (deb) result.push({ platform: 'deb', label: 'Debian/Ubuntu', icon: '📦', url: deb.browser_download_url, size: formatSize(deb.size) });

  return result;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DesktopDownloadSection() {
  const [release, setRelease] = useState<{ version: string; assets: any[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`)
      .then((r) => r.json())
      .then((data) => {
        if (data.tag_name) {
          setRelease({
            version: data.tag_name.replace('desktop-v', 'v'),
            assets: data.assets || [],
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const downloads = release ? getAssetInfo(release.assets) : [];

  if (loading || downloads.length === 0) return null;

  return (
    <section id="download" className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-primary-50 text-primary text-sm font-semibold px-4 py-1.5 rounded-full mb-6">
          <Download className="w-4 h-4" />
          App Desktop
        </div>
        <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
          Baixe o MenuFácil Desktop
        </h2>
        <p className="text-gray-500 text-lg mb-2 max-w-2xl mx-auto">
          PDV completo, impressão térmica, modo offline e muito mais.
          Disponível para Windows, macOS e Linux.
        </p>
        {release && (
          <p className="text-sm text-gray-400 mb-10">Versão {release.version}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {downloads.map((d) => (
            <a
              key={d.platform}
              href={d.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-3 bg-white border border-gray-200 rounded-2xl p-6 hover:border-primary hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
            >
              <span className="text-4xl">{d.icon}</span>
              <div>
                <p className="text-base font-bold text-gray-900 group-hover:text-primary transition-colors">
                  {d.label}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{d.size}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary-50 px-3 py-1.5 rounded-lg group-hover:bg-primary group-hover:text-white transition-all">
                <Download className="w-3 h-3" /> Baixar
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

const BUSINESS_TYPES = [
  { icon: Flame, label: 'Hamburgueria' },
  { icon: Pizza, label: 'Pizzaria' },
  { icon: Fish, label: 'Sushi' },
  { icon: IceCream, label: 'Acaiteria' },
  { icon: Coffee, label: 'Cafeteria' },
  { icon: Cake, label: 'Padaria' },
  { icon: Sandwich, label: 'Lanchonete' },
  { icon: Salad, label: 'Marmitaria' },
  { icon: UtensilsCrossed, label: 'Restaurante' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Share2,
    title: 'Compartilhe seu link',
    description: 'Divulgue seu cardapio digital nas redes sociais, WhatsApp e mesas com QR Code.',
  },
  {
    step: '02',
    icon: Smartphone,
    title: 'Cliente faz o pedido',
    description: 'Seu cliente acessa o cardapio, escolhe os itens e faz o pedido pelo celular.',
  },
  {
    step: '03',
    icon: ShoppingBag,
    title: 'Gerencie e entregue',
    description: 'Receba os pedidos organizados, prepare e despache com controle total.',
  },
];

const ALL_FEATURES = [
  { icon: TrendingUp, title: 'IA de Vendas', desc: 'Descubra seus melhores dias e horários, preveja a demanda e receba sugestões de promoção.' },
  { icon: UtensilsCrossed, title: 'Cardápio Digital', desc: 'Cardápio completo com fotos, categorias e extras personalizáveis.' },
  { icon: ClipboardList, title: 'Gestão de Pedidos', desc: 'Receba e acompanhe pedidos em tempo real do início ao fim.' },
  { icon: Monitor, title: 'KDS - Tela da Cozinha', desc: 'Display de produção para cozinha com atualização automática.' },
  { icon: Truck, title: 'Delivery Completo', desc: 'Zonas de entrega, taxas dinâmicas e rastreamento de pedidos.' },
  { icon: QrCode, title: 'QR Code para Mesas', desc: 'Clientes escaneiam e pedem direto da mesa, sem fila.' },
  { icon: CreditCard, title: 'Pagamento Online', desc: 'Aceite PIX, cartão e dinheiro com controle automático.' },
  { icon: Ticket, title: 'Cupons de Desconto', desc: 'Crie promoções e cupons para atrair e fidelizar clientes.' },
  { icon: Heart, title: 'Programa de Fidelidade', desc: 'Pontos e recompensas automáticas para clientes recorrentes.' },
  { icon: Printer, title: 'Impressão Térmica', desc: 'Imprima pedidos direto na impressora da cozinha.' },
  { icon: BarChart3, title: 'Relatórios Detalhados', desc: 'Dashboard com métricas de vendas, produtos e desempenho.' },
  { icon: MapPin, title: 'Áreas de Entrega', desc: 'Defina zonas com taxas e tempos de entrega personalizados.' },
  { icon: Tags, title: 'Grupos de Extras', desc: 'Adicionais, bordas, tamanhos e complementos flexíveis.' },
  { icon: Users, title: 'Multi-usuário', desc: 'Equipe com diferentes níveis de acesso e permissões.' },
  { icon: Shield, title: 'Painel Seguro', desc: 'Acesso protegido com autenticação JWT e controle de sessão.' },
  { icon: Zap, title: 'Tempo Real', desc: 'Atualizações instantâneas via WebSocket para pedidos e KDS.' },
  { icon: Menu, title: 'Horário de Funcionamento', desc: 'Configure dias e horários de atendimento automaticamente.' },
  { icon: ShoppingBag, title: 'Retirada no Balcão', desc: 'Clientes pedem online e retiram no local, sem taxa de entrega.' },
  { icon: UtensilsCrossed, title: 'Atendimento Presencial', desc: 'Mesas com QR code, comanda digital e divisão de conta.' },
  { icon: CalendarCheck, title: 'Reserva de Mesa', desc: 'Clientes solicitam reserva online, restaurante aprova.' },
  { icon: Map, title: 'Mapa do Salão', desc: 'Visualize suas mesas em tempo real com layout interativo.' },
];

const STATIC_PLANS = [
  {
    id: 'basico',
    name: 'Básico',
    badge: null,
    description: 'Feito para você que só trabalha com delivery e não quer depender somente de marketplaces.',
    price: 249,
    cta: 'Quero assinar',
    inheritsFrom: null,
    features: [
      'Suporte 24h',
      'Gestor de pedidos',
      'Programa de Fidelidade',
      'Cardapio Digital',
      'Integracao com iFood',
      'Pagamento online',
    ],
  },
  {
    id: 'essencial',
    name: 'Essencial',
    badge: 'Popular',
    description: 'Feito para você que atende pelo presencial: seja em mesas, no balcão ou com delivery, e deseja mais gestão para o seu negócio.',
    price: 269,
    cta: 'Quero assinar',
    inheritsFrom: 'Básico',
    features: [
      'PDV + Balcão e Mesas',
      'Controle de Estoque',
      'Ficha técnica',
      'Controle financeiro',
      'App para garçom',
      'QR Code na mesa',
      'Dashboard com relatórios',
    ],
  },
  {
    id: 'completo',
    name: 'Completo',
    badge: 'Recomendado',
    description: 'Feito para atender a operação do seu restaurante de ponta a ponta.',
    price: 349,
    cta: 'Quero assinar',
    inheritsFrom: 'Essencial',
    features: [
      'Fiscal',
      'Integração com contabilidade',
      'NFC-e/CF-e ilimitada',
      'Conciliação de pagamentos',
      'Nota de devolução',
      'Inventário',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    badge: null,
    description: 'Feito para voce que busca um plano sob medida para a sua empresa e com a nossa recomendacao de automacoes e plugins.',
    price: null,
    cta: 'Falar com especialista',
    inheritsFrom: null,
    features: [
      'Sistema KDS',
      'Garcom digital',
      'Gerente de sucesso dedicado',
    ],
    subtitle: 'Sob medida para voce',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [createdSlug, setCreatedSlug] = useState('');

  // Slug check debounce
  const [debouncedSlug, setDebouncedSlug] = useState('');
  const slugCheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const signupRef = useRef<HTMLDivElement>(null);

  const [registerTenant, { isLoading: submitting }] = useRegisterTenantMutation();

  // Only query slug availability if we have a valid debounced slug
  const { data: slugCheckData, isFetching: slugChecking } = useCheckSlugAvailabilityQuery(
    debouncedSlug,
    { skip: !debouncedSlug || debouncedSlug.length < 3 },
  );

  const slugAvailable = debouncedSlug && debouncedSlug.length >= 3
    ? slugCheckData?.available ?? null
    : null;

  // Set default selected plan (Essencial)
  useEffect(() => {
    if (!selectedPlanId) {
      setSelectedPlanId('essencial');
    }
  }, [selectedPlanId]);

  // Scroll to top button
  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 600);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-generate slug
  useEffect(() => {
    if (!slugManuallyEdited) {
      setSlug(slugify(name));
    }
  }, [name, slugManuallyEdited]);

  // Debounced slug check
  const triggerSlugCheck = useCallback((slugValue: string) => {
    if (slugCheckTimer.current) clearTimeout(slugCheckTimer.current);
    if (!slugValue || slugValue.length < 3) {
      setDebouncedSlug('');
      return;
    }
    slugCheckTimer.current = setTimeout(() => {
      setDebouncedSlug(slugValue);
    }, 400);
  }, []);

  useEffect(() => {
    triggerSlugCheck(slug);
    return () => {
      if (slugCheckTimer.current) clearTimeout(slugCheckTimer.current);
    };
  }, [slug, triggerSlugCheck]);

  const scrollToSignup = (planId?: string) => {
    if (planId) setSelectedPlanId(planId);
    signupRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (password.length < 6) {
      setSubmitError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    try {
      await registerTenant({
        name,
        slug,
        email,
        password,
        phone: phone.replace(/\D/g, '') || '',
        plan_id: selectedPlanId,
      }).unwrap();
      setSubmitSuccess(true);
      setCreatedSlug(slug);
    } catch (err: any) {
      if (err?.data?.message) {
        setSubmitError(err.data.message);
      } else {
        setSubmitError('Erro ao criar conta. Tente novamente.');
      }
    }
  };

  // Split features: first (AI) as hero card, remaining as grid
  const [aiFeature, ...gridFeatures] = ALL_FEATURES;

  return (
    <div className="min-h-screen bg-white">

      {/* ===== STICKY NAV ===== */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-lg border-b border-gray-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <img src="/logo-icon.png" alt="MenuFácil" className="w-9 h-9 rounded-xl" />
            <span className="text-xl font-extrabold text-gray-900 tracking-tight">
              Menu<span className="text-primary">Fácil</span>
            </span>
          </div>

          {/* Desktop nav links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-gray-600">
            <button onClick={() => scrollToSection('funcionalidades')} className="hover:text-primary transition-colors">Funcionalidades</button>
            <button onClick={() => scrollToSection('como-funciona')} className="hover:text-primary transition-colors">Como funciona</button>
            <button onClick={() => scrollToSection('planos')} className="hover:text-primary transition-colors">Planos</button>
            <button onClick={() => scrollToSection('download')} className="hover:text-primary transition-colors">Download</button>
          </nav>

          {/* Nav CTA */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/login')}
              className="hidden sm:inline-flex text-sm font-semibold text-gray-700 hover:text-primary transition-colors"
            >
              Entrar
            </button>
            <button
              onClick={() => scrollToSignup()}
              className="bg-primary hover:bg-primary-dark text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-all hover:shadow-lg hover:shadow-primary-200 active:scale-95"
            >
              Começar grátis
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 space-y-1">
            <button onClick={() => scrollToSection('funcionalidades')} className="block w-full text-left text-sm font-semibold text-gray-700 py-2.5 px-3 rounded-xl hover:bg-primary-50 hover:text-primary transition-colors">Funcionalidades</button>
            <button onClick={() => scrollToSection('como-funciona')} className="block w-full text-left text-sm font-semibold text-gray-700 py-2.5 px-3 rounded-xl hover:bg-primary-50 hover:text-primary transition-colors">Como funciona</button>
            <button onClick={() => scrollToSection('planos')} className="block w-full text-left text-sm font-semibold text-gray-700 py-2.5 px-3 rounded-xl hover:bg-primary-50 hover:text-primary transition-colors">Planos</button>
            <button onClick={() => { setMobileMenuOpen(false); navigate('/login'); }} className="block w-full text-left text-sm font-semibold text-gray-700 py-2.5 px-3 rounded-xl hover:bg-primary-50 hover:text-primary transition-colors">Entrar</button>
          </div>
        )}
      </header>

      {/* ===== HERO ===== */}
      <section className="relative pt-24 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden bg-white">
        {/* Subtle green ambient blobs */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary-50/60 via-white to-white pointer-events-none" />
        <div className="absolute top-16 right-0 w-[480px] h-[480px] bg-primary-100/40 rounded-full blur-3xl opacity-60 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-primary-50 rounded-full blur-3xl opacity-30 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">

            {/* Left: copy */}
            <div>
              {/* Eyebrow pill */}
              <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-100 text-primary-dark text-[13px] font-bold px-4 py-2 rounded-full mb-6 tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                Sistema + IA para restaurantes
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] xl:text-6xl font-extrabold text-gray-900 leading-[1.08] mb-5 tracking-tight">
                Seu restaurante vendendo{' '}
                <span className="text-primary">mais</span>
                , todo dia
              </h1>

              <p className="text-lg text-gray-600 max-w-xl mb-8 leading-relaxed">
                Cardápio digital, delivery, PDV e uma IA que mostra <strong className="text-gray-800 font-semibold">quando e o que</strong> seu restaurante vende mais. Tudo numa plataforma só — e <strong className="text-gray-800 font-semibold">sem taxa por pedido</strong>.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-7">
                <button
                  onClick={() => scrollToSignup()}
                  className="bg-primary hover:bg-primary-dark text-white font-bold px-8 py-4 rounded-xl text-base transition-all hover:shadow-xl hover:shadow-primary-200 hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2"
                >
                  Começar grátis
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => scrollToSection('como-funciona')}
                  className="bg-white border-2 border-gray-200 hover:border-primary text-gray-700 hover:text-primary font-semibold px-8 py-4 rounded-xl text-base transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  Ver como funciona
                </button>
              </div>

              {/* Trust line */}
              <div className="flex items-center gap-3 text-sm text-gray-500">
                <span className="text-amber-500 tracking-widest text-base">★★★★★</span>
                <span>+500 restaurantes · sem taxa por pedido · cancele quando quiser</span>
              </div>
            </div>

            {/* Right: dark product-preview card */}
            <div className="hidden lg:block">
              <div className="bg-[#0F1A14] rounded-2xl p-3.5 shadow-[0_30px_60px_-20px_rgba(15,26,20,0.50)]">
                {/* macOS-style dots */}
                <div className="flex gap-1.5 px-1.5 pb-3 pt-0.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2A3A30]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2A3A30]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2A3A30]" />
                </div>
                {/* Inner light panel */}
                <div className="bg-gray-50 rounded-xl p-3.5">
                  {/* Stat tiles row */}
                  <div className="grid grid-cols-3 gap-2 mb-2.5">
                    <div className="bg-primary rounded-xl p-3">
                      <p className="text-[10px] font-bold text-white/80 uppercase tracking-wider mb-1">Vendas hoje</p>
                      <p className="text-xl font-extrabold text-white tracking-tight">R$ 3.480</p>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Pedidos</p>
                      <p className="text-xl font-extrabold text-gray-900 tracking-tight">52</p>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Ticket médio</p>
                      <p className="text-xl font-extrabold text-gray-900 tracking-tight">R$ 66</p>
                    </div>
                  </div>
                  {/* Live order list */}
                  <div className="space-y-2">
                    {[
                      { id: '#1042', name: 'Ana Souza', item: '2x Pizza Margherita', status: 'Preparando', amber: true },
                      { id: '#1041', name: 'João Lima', item: '1x Combo Burger', status: 'Entregue', amber: false },
                      { id: '#1040', name: 'Maria Reis', item: '3x Açaí 500ml', status: 'Entregue', amber: false },
                    ].map((order) => (
                      <div key={order.id} className="flex items-center justify-between bg-white border border-gray-100 rounded-xl px-3 py-2.5">
                        <div>
                          <p className="text-[13px] font-bold text-gray-900">{order.id} · {order.name}</p>
                          <p className="text-[11px] text-gray-500 mt-0.5">{order.item}</p>
                        </div>
                        <span className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full ${order.amber ? 'bg-amber-100 text-amber-700' : 'bg-primary-100 text-primary-dark'}`}>
                          {order.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== STATS STRIP ===== */}
      <div className="border-y border-gray-100 bg-gray-50/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-around flex-wrap gap-6 py-7">
            {[
              { n: '500+', l: 'Restaurantes ativos' },
              { n: '2M+', l: 'Pedidos processados' },
              { n: '+27%', l: 'Vendas no 1º mês¹' },
              { n: '4,9★', l: 'Avaliação dos lojistas' },
            ].map((m) => (
              <div key={m.l} className="text-center px-4">
                <p className="text-3xl font-extrabold text-primary tracking-tight">{m.n}</p>
                <p className="text-sm text-gray-500 mt-1">{m.l}</p>
              </div>
            ))}
          </div>
          <p className="text-center text-[10px] text-gray-400 pb-3">¹ média dos clientes</p>
        </div>
      </div>

      {/* ===== FEATURES BENTO GRID ===== */}
      <section id="funcionalidades" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-xs font-extrabold text-primary uppercase tracking-[.1em]">Funcionalidades</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-3 tracking-tight">
              Tudo pra vender mais e gerir melhor
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto leading-relaxed">
              Da cozinha ao caixa, do delivery à fidelização — e uma IA trabalhando pelo seu lucro.
            </p>
          </div>

          {/* AI feature hero card + wide dark card row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            {/* AI tall card (green gradient) */}
            <div className="lg:row-span-2 bg-gradient-to-br from-primary to-primary-dark rounded-2xl p-7 text-white flex flex-col">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center mb-5">
                <aiFeature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-extrabold mb-3 tracking-tight">{aiFeature.title}</h3>
              <p className="text-white/85 text-sm leading-relaxed mb-6">
                A IA do MenuFácil analisa seu histórico e mostra os <strong className="text-white">melhores dias e horários para vender</strong>, prevê a demanda e sugere a promoção certa na hora certa — pra você nunca mais perder pedido.
              </p>
              <ul className="space-y-2.5 mt-auto">
                {['Melhores dias e horários', 'Previsão de demanda', 'Sugestão de promoções'].map((b) => (
                  <li key={b} className="flex items-center gap-2.5 text-sm">
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3 h-3 text-white" />
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* Wide dark card — Relatórios */}
            <div className="lg:col-span-2 bg-[#0F1A14] rounded-2xl p-7 text-white flex items-center gap-6">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-1.5">Relatórios em tempo real</h3>
                <p className="text-white/75 text-sm leading-relaxed">Vendas, ticket médio, produtos campeões e desempenho da equipe — decisões com dados, na hora.</p>
              </div>
            </div>

            {/* Two regular cards in the second row of wide dark card column */}
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {gridFeatures.slice(0, 2).map((feat) => (
                <div
                  key={feat.title}
                  className="group bg-white border border-gray-100 rounded-2xl p-6 hover:border-primary-100 hover:shadow-lg hover:shadow-primary-50 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-white transition-colors duration-200">
                    <feat.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900 mb-1.5">{feat.title}</h3>
                  <p className="text-gray-500 text-xs leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Remaining features grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {gridFeatures.slice(2).map((feat) => (
              <div
                key={feat.title}
                className="group bg-white border border-gray-100 rounded-2xl p-5 hover:border-primary-100 hover:shadow-lg hover:shadow-primary-50 transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-white transition-colors duration-200">
                  <feat.icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-gray-900 mb-1">{feat.title}</h3>
                <p className="text-gray-500 text-xs leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== BUSINESS TYPES STRIP ===== */}
      <div className="py-12 px-4 sm:px-6 lg:px-8 border-y border-gray-100 bg-gray-50/50">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-xs font-extrabold text-gray-400 uppercase tracking-[.12em] mb-8">
            Atende todo tipo de negócio
          </p>
          <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
            {BUSINESS_TYPES.map((biz) => (
              <div
                key={biz.label}
                className="flex flex-col items-center gap-2 px-4 py-3 rounded-2xl hover:bg-primary-50 transition-colors cursor-default group"
              >
                <div className="w-13 h-13 rounded-2xl bg-white border border-gray-100 group-hover:border-primary-200 flex items-center justify-center transition-all group-hover:shadow-md">
                  <biz.icon className="w-6 h-6 text-gray-400 group-hover:text-primary transition-colors" />
                </div>
                <span className="text-xs font-semibold text-gray-500 group-hover:text-gray-700 transition-colors">{biz.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ===== HOW IT WORKS ===== */}
      <section id="como-funciona" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-xs font-extrabold text-primary uppercase tracking-[.1em]">Como funciona</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-4 tracking-tight">
              No ar hoje, vendendo amanhã
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {HOW_IT_WORKS.map((item, i) => (
              <div key={item.step} className="relative text-center">
                {i < HOW_IT_WORKS.length - 1 && (
                  <div className="hidden md:block absolute top-[23px] left-[58%] w-[84%] h-[2px] bg-gradient-to-r from-primary-200 to-primary-50" />
                )}
                <div className="relative inline-flex items-center justify-center w-[46px] h-[46px] bg-primary rounded-[14px] mb-5 mx-auto">
                  <span className="text-lg font-extrabold text-white">{item.step}</span>
                </div>
                <h3 className="text-base font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed max-w-xs mx-auto">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PRICING ===== */}
      <section id="planos" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-xs font-extrabold text-primary uppercase tracking-[.1em]">Planos</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-3 tracking-tight">
              Escolha o plano e comece a vender
            </h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">
              7 dias grátis. Sem cartão de crédito. Cancele quando quiser.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
            {STATIC_PLANS.map((plan) => {
              const isPopular = plan.badge === 'Popular';
              const isHighlighted = isPopular || plan.badge === 'Recomendado';
              const isPremium = plan.price === null;
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl p-6 flex flex-col transition-all duration-200 hover:-translate-y-1 ${
                    isPopular
                      ? 'bg-white border-2 border-primary shadow-[0_18px_40px_-18px_rgba(22,163,74,0.40)]'
                      : 'bg-white border border-gray-200 hover:border-primary-200 hover:shadow-lg'
                  }`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-4 py-1 rounded-full shadow-md flex items-center gap-1 whitespace-nowrap">
                      <Star className="w-3 h-3" /> {plan.badge.toUpperCase()}
                    </div>
                  )}

                  <p className="text-sm font-bold text-gray-500 mb-1">{plan.name}</p>

                  <p className="text-xs text-gray-400 leading-relaxed mb-5">
                    {plan.description}
                  </p>

                  {plan.price !== null ? (
                    <div className="flex items-baseline gap-1 mb-5">
                      <span className="text-sm text-gray-400">R$</span>
                      <span className="text-4xl font-extrabold text-gray-900 tracking-tight">
                        {plan.price}
                      </span>
                      <span className="text-sm text-gray-400">/mês</span>
                    </div>
                  ) : (
                    <div className="mb-5">
                      <span className="text-sm font-medium text-gray-400">Valor sob consulta</span>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      if (isPremium) {
                        window.open('https://wa.me/5500000000000?text=Ol%C3%A1%2C%20quero%20saber%20mais%20sobre%20o%20plano%20Premium!', '_blank');
                      } else {
                        scrollToSignup(plan.id);
                      }
                    }}
                    className={`w-full py-3 rounded-xl font-bold transition-all text-sm mb-5 active:scale-95 ${
                      isPopular
                        ? 'bg-primary text-white hover:bg-primary-dark hover:shadow-lg hover:shadow-primary-200'
                        : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-primary hover:text-primary'
                    }`}
                  >
                    {plan.cta}
                  </button>

                  {plan.inheritsFrom && (
                    <p className="text-xs font-semibold text-gray-400 mb-2.5">
                      Tudo do {plan.inheritsFrom} e mais:
                    </p>
                  )}
                  {isPremium && (
                    <p className="text-xs font-semibold text-gray-400 mb-2.5">
                      {'subtitle' in plan ? (plan as any).subtitle : 'Sob medida para voce'}
                    </p>
                  )}
                  {!plan.inheritsFrom && !isPremium && (
                    <p className="text-xs font-semibold text-gray-400 mb-2.5">
                      Este plano inclui:
                    </p>
                  )}

                  <ul className="space-y-2.5 flex-1">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2 text-sm text-gray-600">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                          isHighlighted ? 'bg-primary-50' : 'bg-primary-50'
                        }`}>
                          <Check className="w-3 h-3 text-primary" />
                        </div>
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== CTA BAND ===== */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="bg-gradient-to-br from-primary to-primary-900 rounded-3xl p-10 sm:p-14 text-center text-white">
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-3 tracking-tight">Pronto para vender mais?</h2>
            <p className="text-white/85 text-lg mb-8 max-w-lg mx-auto leading-relaxed">
              Junte-se a centenas de restaurantes que já crescem com o MenuFácil. 7 dias grátis, sem cartão.
            </p>
            <button
              onClick={() => scrollToSignup()}
              className="inline-flex items-center gap-2 bg-white text-primary font-bold px-8 py-4 rounded-xl text-base hover:bg-gray-50 transition-all active:scale-95 hover:shadow-xl"
            >
              Criar minha conta grátis →
            </button>
          </div>
        </div>
      </section>

      {/* ===== SIGNUP FORM ===== */}
      <section id="cadastro" ref={signupRef} className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-extrabold text-primary uppercase tracking-[.1em]">Cadastro</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-3 mb-3 tracking-tight">
              Crie sua conta grátis
            </h2>
            <p className="text-gray-500 text-lg">
              Configure em minutos. <strong className="text-gray-700">7 dias grátis</strong>, sem compromisso.
            </p>
          </div>

          {submitSuccess ? (
            <div className="text-center p-10 rounded-2xl bg-primary-50 border-2 border-primary-200">
              <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <Check className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Conta criada com sucesso!</h3>
              <p className="text-gray-600 mb-8">
                Seu restaurante já está pronto. Acesse o painel administrativo para configurar tudo.
              </p>
              <button
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-bold px-8 py-4 rounded-xl transition-all hover:shadow-lg hover:shadow-primary-200 active:scale-95"
              >
                Acessar painel admin
                <ArrowRight className="w-5 h-5" />
              </button>
              <p className="mt-6 text-sm text-gray-500">
                Seu cardápio digital:{' '}
                <a href={`/${createdSlug}`} className="font-semibold text-primary hover:underline">
                  menufacil.com/{createdSlug}
                </a>
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/60 border border-gray-100 p-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Name */}
                <div>
                  <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Nome do estabelecimento
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Pizzaria do Joao"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>

                {/* Slug */}
                <div>
                  <label htmlFor="slug" className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Endereço do seu cardápio
                  </label>
                  <div className="flex items-stretch">
                    <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-gray-200 bg-gray-50 text-gray-500 text-sm font-medium">
                      menufacil.com/
                    </span>
                    <div className="relative flex-1">
                      <input
                        id="slug"
                        type="text"
                        required
                        value={slug}
                        onChange={(e) => {
                          setSlugManuallyEdited(true);
                          setSlug(slugify(e.target.value));
                        }}
                        className="w-full px-4 py-3 rounded-r-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        placeholder="pizzaria-do-joao"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {slugChecking && <Loader2 className="w-4 h-4 animate-spin text-gray-400" />}
                        {!slugChecking && slugAvailable === true && <Check className="w-4 h-4 text-primary" />}
                        {!slugChecking && slugAvailable === false && <X className="w-4 h-4 text-red-500" />}
                      </div>
                    </div>
                  </div>
                  {!slugChecking && slugAvailable === false && (
                    <p className="mt-1.5 text-xs text-red-500 font-medium">Este endereço já está em uso.</p>
                  )}
                  {!slugChecking && slugAvailable === true && (
                    <p className="mt-1.5 text-xs text-primary font-medium">Endereço disponível!</p>
                  )}
                </div>

                {/* Email + Phone row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      E-mail
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 mb-1.5">
                      WhatsApp <span className="text-gray-400 font-normal">(opcional)</span>
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                      placeholder="(11) 99999-9999"
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Senha
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full px-4 py-3 pr-12 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Plan selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Escolha seu plano
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {STATIC_PLANS.filter((p) => p.price !== null).map((plan) => (
                      <label
                        key={plan.id}
                        className={`relative flex flex-col items-center p-3 sm:p-4 rounded-xl border-2 cursor-pointer transition-all ${
                          selectedPlanId === plan.id
                            ? 'border-primary bg-primary-50 shadow-md shadow-primary-100'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="plan"
                          value={plan.id}
                          checked={selectedPlanId === plan.id}
                          onChange={() => setSelectedPlanId(plan.id)}
                          className="sr-only"
                        />
                        <span className="text-xs sm:text-sm font-bold text-gray-900">{plan.name}</span>
                        <span className="text-sm sm:text-base font-extrabold text-primary">R${plan.price}</span>
                        <span className="text-[10px] text-gray-400">/mês</span>
                        {selectedPlanId === plan.id && (
                          <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-primary rounded-full flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </label>
                    ))}
                  </div>
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm font-medium">
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || slugAvailable === false}
                  className="w-full bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl text-base transition-all hover:shadow-lg hover:shadow-primary-200 active:scale-95 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Criando sua conta...
                    </>
                  ) : (
                    <>
                      Criar minha conta grátis
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-gray-400">
                  Ao criar sua conta, você concorda com nossos Termos de Uso e Política de Privacidade.
                </p>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* ===== DOWNLOAD DESKTOP ===== */}
      <DesktopDownloadSection />

      {/* ===== FOOTER ===== */}
      <footer className="bg-[#0F1A14] text-gray-400 pt-12 pb-8 px-4 sm:px-6 lg:px-8 mt-0">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between gap-10 pb-10">
            {/* Brand + tagline */}
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5 mb-4">
                <img src="/logo-icon.png" alt="MenuFácil" className="w-9 h-9 rounded-xl" />
                <span className="text-xl font-extrabold text-white tracking-tight">
                  Menu<span className="text-primary">Fácil</span>
                </span>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed">
                A plataforma completa para o seu restaurante vender mais e gerir melhor.
              </p>
            </div>

            {/* Footer columns */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
              <div>
                <h4 className="text-white text-sm font-bold mb-3">Produto</h4>
                <div className="space-y-2">
                  <button onClick={() => scrollToSection('funcionalidades')} className="block text-sm text-gray-500 hover:text-white transition-colors">Funcionalidades</button>
                  <button onClick={() => scrollToSection('planos')} className="block text-sm text-gray-500 hover:text-white transition-colors">Planos</button>
                  <button onClick={() => scrollToSection('como-funciona')} className="block text-sm text-gray-500 hover:text-white transition-colors">Como funciona</button>
                </div>
              </div>
              <div>
                <h4 className="text-white text-sm font-bold mb-3">Empresa</h4>
                <div className="space-y-2">
                  <span className="block text-sm text-gray-500">Sobre</span>
                  <span className="block text-sm text-gray-500">Contato</span>
                  <span className="block text-sm text-gray-500">Blog</span>
                </div>
              </div>
              <div>
                <h4 className="text-white text-sm font-bold mb-3">Suporte</h4>
                <div className="space-y-2">
                  <span className="block text-sm text-gray-500">Central de ajuda</span>
                  <span className="block text-sm text-gray-500">WhatsApp</span>
                  <button onClick={() => scrollToSignup()} className="block text-sm text-gray-500 hover:text-white transition-colors">Cadastro</button>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#1E2C24] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-gray-600">
              MenuFácil &copy; {new Date().getFullYear()}. Todos os direitos reservados.
            </p>
            <p className="text-xs text-gray-600">
              Feito com <span className="text-primary">♥</span> para restaurantes brasileiros
            </p>
          </div>
        </div>
      </footer>

      {/* ===== FLOATING WHATSAPP BUTTON ===== */}
      <a
        href="https://wa.me/5500000000000?text=Ol%C3%A1%2C%20quero%20saber%20mais%20sobre%20o%20MenuFacil!"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 left-6 z-50 w-14 h-14 bg-[#25D366] hover:bg-[#20BD5A] text-white rounded-full flex items-center justify-center shadow-lg shadow-green-500/30 hover:scale-110 transition-all"
        title="Fale conosco pelo WhatsApp"
      >
        <MessageCircle className="w-6 h-6" />
      </a>

      {/* ===== SCROLL TO TOP ===== */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-50 w-12 h-12 bg-white border border-gray-200 text-gray-600 hover:text-primary hover:border-primary rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-105 active:scale-95"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
