/**
 * Seul point d'entrée des icônes (SPEC §4). Imports nommés uniquement.
 * L'existence de chaque nom dans la version installée est vérifiée par test.
 */
import {
  ALargeSmall,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Delete,
  Download,
  Droplet,
  EyeOff,
  FaceSlightlySmiling,
  Fingerprint,
  HeartHandshake,
  Info,
  Languages,
  Lock,
  Minus,
  Moon,
  Pencil,
  Pill,
  Plus,
  Search,
  Smartphone,
  Sun,
  SunMoon,
  Sunrise,
  Clock,
  Timer,
  Trash2,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react-native';

export type { LucideIcon };

/** Correspondances métier imposées par la SPEC. */
export const iconesMetier = {
  flux: Droplet,
  calendrier: CalendarDays,
  ajouter: Plus,
  contraception: Pill,
  urgence: Timer,
  comprendre: BookOpen,
  moi: UserRound,
  verrou: Lock,
  masquer: EyeOff,
  rappel: Bell,
  export: Download,
  suppression: Trash2,
  soin: HeartHandshake,
} as const satisfies Record<string, LucideIcon>;

export type NomIconeMetier = keyof typeof iconesMetier;

/** Icônes d'interface des composants de base. */
export const iconesInterface = {
  fermer: X,
  valide: Check,
  precedent: ChevronLeft,
  suivant: ChevronRight,
  alerte: CircleAlert,
  info: Info,
  effacer: Delete,
  biometrie: Fingerprint,
  moins: Minus,
  plus: Plus,
  recherche: Search,
  heure: Clock,
  modifier: Pencil,
  retour: ArrowLeft,
  ouvrir: ArrowUpRight,
  deroulant: ChevronDown,
  humeur: FaceSlightlySmiling,
  tendances: Sunrise,
  langue: Languages,
  theme: SunMoon,
  themeTelephone: Smartphone,
  themeClair: Sun,
  themeSombre: Moon,
  tailleTexte: ALargeSmall,
} as const satisfies Record<string, LucideIcon>;
