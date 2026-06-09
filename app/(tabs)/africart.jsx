import { useRouter } from 'expo-router';
import { ArrowLeft, CreditCard, Gift, Share2, Sparkles, Users } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from 'react-native-reanimated';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { getOrCreateAfriCart, getPercentage } from '../services/afriCartService';

const { width } = Dimensions.get('window');
const CARD_WIDTH = Math.min(width - 40, 380);
const CARD_HEIGHT = 230;
const TIERS = [500, 1000, 1500, 2000, 2500, 3000];

export default function AfriCartScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { theme } = useTheme();
  const { language } = useLanguage();
  const [africart, setAfricart] = useState(null);
  const [loading, setLoading] = useState(true);
  const pulse = useSharedValue(1);

  const loadAfriCart = useCallback(async () => {
    setLoading(true);
    const data = await getOrCreateAfriCart(user.uid);
    setAfricart(data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (user) {
      loadAfriCart();
    } else {
      setLoading(false);
    }

    pulse.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 900 }),
        withTiming(1, { duration: 900 })
      ),
      -1,
      true
    );
  }, [loadAfriCart, pulse, user]);

  const points = africart?.points || 0;
  const currentPercent = getPercentage(points);
  const nextTier = useMemo(() => TIERS.find(tier => points < tier), [points]);
  const progressMax = nextTier || TIERS[TIERS.length - 1];
  const progress = Math.min(100, Math.round((points / progressMax) * 100));

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const handleShareReferralCode = async () => {
    if (!user?.referralCode) return;
    const message = language === 'English'
      ? `Join me on AfriSales! Use my referral code: ${user.referralCode}`
      : language === 'Español'
        ? `Unete a AfriSales! Usa mi codigo de referencia: ${user.referralCode}`
        : `Rejoins-moi sur AfriSales ! Utilise mon code de parrainage : ${user.referralCode}`;
    await Share.share({ message });
  };

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={[styles.iconButton, { backgroundColor: theme.soft }]}>
            <ArrowLeft size={22} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>AfriCart</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.center}>
          <CreditCard size={56} color="#DC2626" strokeWidth={1.5} />
          <Text style={[styles.loginTitle, { color: theme.text }]}>Carte fidelite indisponible</Text>
          <Text style={[styles.loginText, { color: theme.muted }]}>Connectez-vous pour voir vos points et vos avantages.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.iconButton, { backgroundColor: theme.soft }]}>
          <ArrowLeft size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Fidelite</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#DC2626" />
            <Text style={styles.loadingText}>Chargement de votre carte...</Text>
          </View>
        ) : (
          <>
            <Animated.View entering={FadeInUp.duration(450)} style={[styles.card, cardAnimatedStyle]}>
              <View style={styles.cardTopRow}>
                <View style={styles.brandBlock}>
                  <Text style={styles.cardKicker}>AFRICART</Text>
                  <Text style={styles.cardTitle}>Carte fidelite</Text>
                </View>
                <View style={styles.cardChip}>
                  <CreditCard size={22} color="#FFFFFF" />
                </View>
              </View>

              <Text style={styles.cardNumber}>**** **** **** {String(user.referralCode || '0000').slice(-4)}</Text>
              <Text style={styles.cardName}>{user.displayName || user.email || 'Utilisateur'}</Text>

              <View style={styles.cardFooter}>
                <View>
                  <Text style={styles.cardLabel}>Code</Text>
                  <Text style={styles.cardValue}>{user.referralCode || 'EN COURS'}</Text>
                </View>
                <View>
                  <Text style={styles.cardLabel}>Solde</Text>
                  <Text style={styles.cardValue}>{points} pts</Text>
                </View>
              </View>
            </Animated.View>

            <TouchableOpacity style={styles.shareButton} onPress={handleShareReferralCode}>
              <Share2 size={18} color="#FFFFFF" />
              <Text style={styles.shareButtonText}>Partager mon code de parrainage</Text>
            </TouchableOpacity>

            <Animated.View entering={FadeInDown.delay(120).duration(450)} style={styles.statsRow}>
              <View style={[styles.statBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Gift size={20} color="#DC2626" />
                <Text style={[styles.statValue, { color: theme.text }]}>{currentPercent}%</Text>
                <Text style={[styles.statLabel, { color: theme.muted }]}>Reduction</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Users size={20} color="#DC2626" />
                <Text style={[styles.statValue, { color: theme.text }]}>{user.referralCount || 0}</Text>
                <Text style={[styles.statLabel, { color: theme.muted }]}>Filleuls</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Sparkles size={20} color="#DC2626" />
                <Text style={[styles.statValue, { color: theme.text }]}>{nextTier ? nextTier - points : 0}</Text>
                <Text style={[styles.statLabel, { color: theme.muted }]}>Pts restants</Text>
              </View>
            </Animated.View>

            <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Progression</Text>
                <Text style={styles.sectionMeta}>{progress}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progress}%` }]} />
              </View>
              <Text style={[styles.helperText, { color: theme.muted }]}>
                {nextTier
                  ? `${nextTier - points} pts avant le prochain palier`
                  : 'Vous avez atteint le meilleur palier disponible'}
              </Text>
            </View>

            <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Paliers de reduction</Text>
              <View style={styles.tiersList}>
                {TIERS.map((tier) => {
                  const active = points >= tier;
                  return (
                    <View key={tier} style={[styles.tierItem, active && styles.tierItemActive]}>
                      <View style={[styles.tierDot, active && styles.tierDotActive]} />
                      <Text style={[styles.tierText, active && styles.tierTextActive]}>
                        {tier} pts
                      </Text>
                      <Text style={[styles.tierPercent, active && styles.tierTextActive]}>
                        {(tier / 100).toFixed(1)}%
                      </Text>
                    </View>
                  );
                })}
              </View>
              <Text style={styles.helperText}>
                Utilisez vos points au panier pour des reductions sur les commandes de 80 000 FCFA minimum.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 58 : 42,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#111827' },
  headerSpacer: { width: 42 },
  scrollContent: { flexGrow: 1, padding: 20, alignItems: 'center', paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: { marginTop: 12, color: '#6B7280', fontSize: 15, fontWeight: '600' },
  loginTitle: { marginTop: 18, fontSize: 20, color: '#111827', fontWeight: '900' },
  loginText: { marginTop: 8, fontSize: 15, color: '#6B7280', textAlign: 'center', lineHeight: 22 },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 24,
    padding: 22,
    backgroundColor: '#111827',
    justifyContent: 'space-between',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 14,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brandBlock: { gap: 4 },
  cardKicker: { color: '#FCA5A5', fontSize: 12, fontWeight: '900', letterSpacing: 2 },
  cardTitle: { color: '#FFFFFF', fontSize: 25, fontWeight: '900' },
  cardChip: {
    width: 46,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardNumber: {
    color: '#F9FAFB',
    fontSize: 19,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 2,
  },
  cardName: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', textTransform: 'uppercase' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', gap: 18 },
  cardLabel: { color: 'rgba(255,255,255,0.62)', fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  cardValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', marginTop: 3 },
  statsRow: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 26, marginBottom: 16 },
  shareButton: {
    width: '100%',
    marginTop: 18,
    backgroundColor: '#DC2626',
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    minHeight: 108,
  },
  statValue: { color: '#111827', fontSize: 22, fontWeight: '900', marginTop: 10 },
  statLabel: { color: '#6B7280', fontSize: 12, fontWeight: '700', marginTop: 3 },
  section: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    marginTop: 12,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, color: '#111827', fontWeight: '900', marginBottom: 14 },
  sectionMeta: { fontSize: 14, color: '#DC2626', fontWeight: '900', marginBottom: 14 },
  progressTrack: { height: 12, backgroundColor: '#F3F4F6', borderRadius: 6, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#DC2626', borderRadius: 6 },
  helperText: { color: '#6B7280', fontSize: 13, lineHeight: 20, marginTop: 12 },
  tiersList: { gap: 10 },
  tierItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  tierItemActive: { backgroundColor: '#FEF2F2' },
  tierDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#D1D5DB', marginRight: 12 },
  tierDotActive: { backgroundColor: '#DC2626' },
  tierText: { flex: 1, color: '#374151', fontSize: 15, fontWeight: '800' },
  tierPercent: { color: '#6B7280', fontSize: 15, fontWeight: '900' },
  tierTextActive: { color: '#DC2626' },
});
