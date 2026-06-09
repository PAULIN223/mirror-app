import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function CodeScreen() {
  const router = useRouter();
  const { user, updateReferralCode } = useAuth();
  const { theme, isDarkMode } = useTheme();
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [newCode, setNewCode] = useState('');

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Retour</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mon Code</Text>
        </View>
        <View style={styles.content}>
          <Text style={[styles.notConnectedText, { color: theme.muted }]}>
            Veuillez vous connecter pour voir votre code de parrainage.
          </Text>
        </View>
      </View>
    );
  }

  const handleSaveCode = async () => {
    if (!newCode.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer un code de parrainage');
      return;
    }

    setLoading(true);
    const result = await updateReferralCode(newCode.trim());
    setLoading(false);

    if (result.success) {
      Alert.alert('Succès', 'Votre code de parrainage a été mis à jour');
      setIsEditing(false);
      setNewCode('');
    } else {
      Alert.alert('Erreur', result.error);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setNewCode('');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mon Code de Parrainage</Text>
      </View>

      <View style={styles.content}>
        <View style={[styles.codeCard, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: isDarkMode ? 1 : 0, shadowOpacity: isDarkMode ? 0 : 0.1, elevation: isDarkMode ? 0 : 3 }]}>
          <Text style={[styles.codeLabel, { color: theme.muted }]}>
            {isEditing ? 'Nouveau code de parrainage' : 'Votre code de parrainage'}
          </Text>
          
          {isEditing ? (
            <View style={styles.editContainer}>
              <TextInput
                style={[styles.editInput, { backgroundColor: theme.soft, color: theme.text }]}
                value={newCode}
                onChangeText={setNewCode}
                placeholder="Entrez votre nouveau code"
                placeholderTextColor={theme.placeholder}
                autoCapitalize="characters"
                maxLength={8}
                autoCorrect={false}
              />
              <Text style={styles.editHint}>
                8 caractères max (lettres majuscules et chiffres)
              </Text>
              <View style={styles.editButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCancelEdit}
                  disabled={loading}
                >
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveButton, loading && styles.saveButtonDisabled]}
                  onPress={handleSaveCode}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.saveButtonText}>Enregistrer</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.codeContainer}>
                <Text style={styles.codeText}>
                  {user.referralCode || 'En cours de génération...'}
                </Text>
              </View>
              <Text style={[styles.codeDescription, { color: theme.muted }]}>
                {"Partagez ce code avec vos amis pour qu'ils puissent s'inscrire"}
              </Text>
            </>
          )}
        </View>

        {!isEditing && (
          <TouchableOpacity 
            style={[styles.editCodeButton, { backgroundColor: theme.card, borderColor: theme.accent }]}
            onPress={() => setIsEditing(true)}
          >
            <Text style={styles.editCodeButtonText}>✏️ Modifier mon code</Text>
          </TouchableOpacity>
        )}

        <View style={[styles.infoCard, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: isDarkMode ? 1 : 0, shadowOpacity: isDarkMode ? 0 : 0.1, elevation: isDarkMode ? 0 : 3 }]}>
          <Text style={[styles.infoTitle, { color: theme.text }]}>Comment ça marche?</Text>
          <Text style={[styles.infoText, { color: theme.muted }]}>
            1. Partagez votre code de parrainage avec vos amis{'\n'}
            2. Vos amis utilisent ce code lors de leur inscription{'\n'}
            3. Vous gagnez des filleuls qui s&apos;ajoutent à votre compteur
          </Text>
        </View>

        {user.referralCount > 0 && (
          <View style={[styles.statsCard, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: isDarkMode ? 1 : 0, shadowOpacity: isDarkMode ? 0 : 0.1, elevation: isDarkMode ? 0 : 3 }]}>
            <Text style={[styles.statsTitle, { color: theme.text }]}>Vos statistiques</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{user.referralCount}</Text>
                <Text style={styles.statLabel}>
                  {user.referralCount === 1 ? 'filleul' : 'filleuls'}
                </Text>
              </View>
            </View>
          </View>
        )}

        <TouchableOpacity 
          style={styles.shareButton}
          onPress={async () => {
            const { Share } = require('react-native');
            try {
              await Share.share({
                message: `Rejoins-moi sur l&apos;application! Utilise mon code de parrainage: ${user.referralCode} pour t'inscrire.`,
              });
            } catch (error) {
              console.error('Erreur lors du partage:', error);
            }
          }}
        >
          <Text style={styles.shareButtonText}>📤 Partager mon code</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    backgroundColor: '#DC2626',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  notConnectedText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 50,
  },
  codeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 16,
  },
  codeLabel: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 16,
  },
  codeContainer: {
    backgroundColor: '#DC2626',
    paddingVertical: 20,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginBottom: 16,
  },
  codeText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    fontFamily: 'monospace',
    letterSpacing: 4,
  },
  codeDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 24,
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  statItem: {
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  shareButton: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  shareButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  editCodeButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  editCodeButtonText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '600',
  },
  editContainer: {
    width: '100%',
    alignItems: 'center',
  },
  editInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 20,
    color: '#1F2937',
    fontFamily: 'monospace',
    letterSpacing: 4,
    width: '100%',
    textAlign: 'center',
    marginBottom: 8,
  },
  editHint: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 16,
  },
  editButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
  },
  cancelButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  cancelButtonText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
