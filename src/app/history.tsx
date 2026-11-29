import { useCallback, useEffect, useState, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import logoAsset from '../../assets/brand/logo.png';
import { FISH_BY_INDEX } from '../data/fish';
import {
  API_BASE_URL,
  archiveScan,
  deleteScan,
  fetchHistory,
  messageOf,
  restoreScan,
  updateScan,
  type ScanRecord,
} from '../lib/api';
import { colors, radius, shadow, spacing } from '../theme';

type Tab = 'active' | 'archived';
type IconName = ComponentProps<typeof Ionicons>['name'];

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** Format the MySQL timestamp ("YYYY-MM-DD HH:MM:SS") without relying on Intl. */
function formatDateTime(value: string): string {
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;

  const datePart = `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;

  return `${datePart} · ${hour12}:${minutes} ${suffix}`;
}

export default function HistoryScreen() {
  const [tab, setTab] = useState<Tab>('active');
  const [items, setItems] = useState<ScanRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ id: number; action: string } | null>(null);

  const [editing, setEditing] = useState<ScanRecord | null>(null);
  const [editNote, setEditNote] = useState('');
  const [editIndex, setEditIndex] = useState(0);
  const [savingEdit, setSavingEdit] = useState(false);

  /**
   * Load the list. Every setState happens after the `await`, so calling this
   * from an effect never sets state synchronously (react-hooks/set-state-in-effect).
   */
  const load = useCallback(async (activeTab: Tab) => {
    try {
      const result = await fetchHistory(activeTab);
      setItems(result.items);
      setTotal(result.total);
      setError(null);
    } catch (e) {
      setItems([]);
      setTotal(0);
      setError(messageOf(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Fetch on mount and whenever the tab changes. setState only happens in
  // async callbacks here, never synchronously in the effect body.
  useEffect(() => {
    let cancelled = false;

    fetchHistory(tab)
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
        setError(null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setItems([]);
        setTotal(0);
        setError(messageOf(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tab]);

  /** Run a row action (archive / restore / delete), then refresh the list. */
  const runRowAction = useCallback(
    async (id: number, action: string, request: () => Promise<unknown>, failureTitle: string) => {
      setBusy({ id, action });
      try {
        await request();
        await load(tab);
      } catch (e) {
        Alert.alert(failureTitle, messageOf(e));
      } finally {
        setBusy(null);
      }
    },
    [load, tab],
  );

  const openEdit = (record: ScanRecord) => {
    setEditNote(record.note ?? '');
    setEditIndex(record.class_index);
    setEditing(record);
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSavingEdit(true);
    try {
      await updateScan(editing.id, { note: editNote.trim(), classIndex: editIndex });
      setEditing(null);
      await load(tab);
    } catch (e) {
      Alert.alert('Could not save changes', messageOf(e));
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDelete = (record: ScanRecord) => {
    Alert.alert(
      'Delete permanently?',
      `This removes the ${record.local_name} scan from the database. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            void runRowAction(record.id, 'delete', () => deleteScan(record.id), 'Delete failed'),
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {(['active', 'archived'] as Tab[]).map((value) => {
          const selected = tab === value;
          return (
            <Pressable
              key={value}
              style={[styles.tab, selected && styles.tabActive]}
              onPress={() => {
                setLoading(true);
                setTab(value);
              }}
            >
              <Ionicons
                name={value === 'active' ? 'list-outline' : 'archive-outline'}
                size={16}
                color={selected ? '#FFFFFF' : colors.primary}
              />
              <Text style={[styles.tabText, selected && styles.tabTextActive]}>
                {value === 'active' ? 'Active scans' : 'Archived'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error !== null && !loading && (
        <View style={styles.errorBanner}>
          <Ionicons name="cloud-offline-outline" size={20} color={colors.danger} />
          <View style={styles.errorBody}>
            <Text style={styles.errorTitle}>Could not reach the server</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.errorServer} numberOfLines={1}>
              {API_BASE_URL || 'API URL not configured in app.json'}
            </Text>
          </View>
          <Pressable style={styles.retryButton} onPress={() => { setLoading(true); void load(tab); }}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.centerText}>Loading history…</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(record) => String(record.id)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load(tab);
              }}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Image source={logoAsset} style={styles.emptyLogo} resizeMode="contain" />
              <Text style={styles.emptyTitle}>
                {error ? 'No connection' : tab === 'active' ? 'No scans yet' : 'Nothing archived'}
              </Text>
              <Text style={styles.emptyBody}>
                {error
                  ? 'Start Apache and MySQL in the XAMPP Control Panel, then tap Retry.'
                  : tab === 'active'
                    ? 'Every fish you scan is saved here automatically.'
                    : 'Archived scans stay here until you restore or delete them.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <HistoryRow
              record={item}
              busy={busy?.id === item.id ? busy.action : null}
              onEdit={() => openEdit(item)}
              onArchive={() =>
                void runRowAction(item.id, 'archive', () => archiveScan(item.id), 'Archive failed')
              }
              onRestore={() =>
                void runRowAction(item.id, 'restore', () => restoreScan(item.id), 'Restore failed')
              }
              onDelete={() => confirmDelete(item)}
            />
          )}
          ListFooterComponent={
            items.length > 0 ? (
              <Text style={styles.footer}>
                {total} {total === 1 ? 'record' : 'records'} · {API_BASE_URL}
              </Text>
            ) : undefined
          }
        />
      )}

      <EditModal
        visible={editing !== null}
        note={editNote}
        classIndex={editIndex}
        saving={savingEdit}
        onChangeNote={setEditNote}
        onChangeClassIndex={setEditIndex}
        onClose={() => setEditing(null)}
        onSave={() => void saveEdit()}
      />
    </View>
  );
}

/* ------------------------------------------------------------------- row */

function HistoryRow({
  record,
  busy,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: {
  record: ScanRecord;
  /** Name of the action currently running on this row, or null. */
  busy: string | null;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  const archived = record.status === 'archived';
  const rowLocked = busy !== null;

  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        {record.image_url ? (
          <Image source={{ uri: record.image_url }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Ionicons name="fish-outline" size={26} color={colors.primaryLight} />
          </View>
        )}

        <View style={styles.rowInfo}>
          <Text style={styles.rowName} numberOfLines={1}>
            {record.local_name}
          </Text>
          <Text style={styles.rowEnglish} numberOfLines={1}>
            {record.english_name}
          </Text>
          <Text style={styles.rowScientific} numberOfLines={1}>
            {record.scientific_name}
          </Text>

          <View style={styles.rowMeta}>
            <View style={styles.confidencePill}>
              <Text style={styles.confidencePillText}>{Math.round(record.confidence)}%</Text>
            </View>
            <Text style={styles.rowDate}>{formatDateTime(record.created_at)}</Text>
          </View>
        </View>
      </View>

      {record.note ? (
        <Text style={styles.rowNote} numberOfLines={2}>
          “{record.note}”
        </Text>
      ) : null}

      <View style={styles.rowActions}>
        {archived ? (
          <>
            <RowButton
              icon="arrow-undo-outline"
              label="Restore"
              onPress={onRestore}
              disabled={rowLocked}
              busy={busy === 'restore'}
            />
            <RowButton
              icon="trash-outline"
              label="Delete"
              danger
              onPress={onDelete}
              disabled={rowLocked}
              busy={busy === 'delete'}
            />
          </>
        ) : (
          <>
            <RowButton
              icon="create-outline"
              label="Edit"
              onPress={onEdit}
              disabled={rowLocked}
              busy={busy === 'edit'}
            />
            <RowButton
              icon="archive-outline"
              label="Archive"
              onPress={onArchive}
              disabled={rowLocked}
              busy={busy === 'archive'}
            />
          </>
        )}
      </View>
    </View>
  );
}

function RowButton({
  icon,
  label,
  onPress,
  danger = false,
  disabled = false,
  busy = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.rowButton,
        danger && styles.rowButtonDanger,
        (disabled || pressed) && styles.rowButtonPressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {busy ? (
        <ActivityIndicator size="small" color={danger ? colors.danger : colors.primary} />
      ) : (
        <Ionicons name={icon} size={16} color={danger ? colors.danger : colors.primary} />
      )}
      <Text style={[styles.rowButtonText, danger && styles.rowButtonTextDanger]}>{label}</Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------ edit modal */

function EditModal({
  visible,
  note,
  classIndex,
  saving,
  onChangeNote,
  onChangeClassIndex,
  onClose,
  onSave,
}: {
  visible: boolean;
  note: string;
  classIndex: number;
  saving: boolean;
  onChangeNote: (value: string) => void;
  onChangeClassIndex: (value: number) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit scan</Text>
              <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
                <Ionicons name="close" size={22} color={colors.muted} />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Species</Text>
            <Text style={styles.fieldHint}>Use this if the model picked the wrong fish.</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {FISH_BY_INDEX.map((fish) => {
                const selected = fish.index === classIndex;
                return (
                  <Pressable
                    key={fish.id}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => onChangeClassIndex(fish.index)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {fish.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.fieldLabel, styles.fieldLabelSpaced]}>Note</Text>
            <TextInput
              style={styles.input}
              value={note}
              onChangeText={onChangeNote}
              placeholder="e.g. bought at Carbon Market, small one"
              placeholderTextColor={colors.muted}
              maxLength={255}
              multiline
            />
            <Text style={styles.counter}>{note.length}/255</Text>

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.cancelButton, saving && styles.buttonDisabled]}
                onPress={onClose}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.saveButton, saving && styles.buttonDisabled]}
                onPress={onSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={colors.primaryDark} />
                ) : (
                  <Text style={styles.saveButtonText}>Save changes</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

/* ---------------------------------------------------------------- styles */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.card,
  },
  tabActive: {
    backgroundColor: colors.brand,
    ...shadow.sm,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: '#F3C7C2',
    backgroundColor: colors.dangerBackground,
  },
  errorBody: {
    flex: 1,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.danger,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.text,
    marginTop: 2,
  },
  errorServer: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 4,
  },
  retryButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.danger,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    padding: spacing.md,
    paddingTop: 0,
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  emptyLogo: {
    width: 84,
    height: 84,
    opacity: 0.9,
  },
  centerText: {
    fontSize: 14,
    color: colors.muted,
    marginTop: spacing.sm,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.sm,
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: 'center',
  },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    ...shadow.sm,
  },
  rowTop: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radius.sm,
    backgroundColor: '#E7EFF5',
  },
  thumbEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: {
    flex: 1,
  },
  rowName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  rowEnglish: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 1,
  },
  rowScientific: {
    fontSize: 12,
    fontStyle: 'italic',
    color: colors.primaryLight,
    marginTop: 1,
  },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  confidencePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: '#E4F5EC',
  },
  confidencePillText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.success,
  },
  rowDate: {
    fontSize: 12,
    color: colors.muted,
    flexShrink: 1,
  },
  rowNote: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text,
    marginTop: spacing.sm,
    marginLeft: 72,
    fontStyle: 'italic',
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginLeft: 72,
  },
  rowButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.card,
  },
  rowButtonDanger: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerBackground,
  },
  rowButtonPressed: {
    opacity: 0.6,
  },
  rowButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  rowButtonTextDanger: {
    color: colors.danger,
  },
  footer: {
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 52, 79, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.md,
  },
  fieldLabelSpaced: {
    marginTop: spacing.md,
  },
  fieldHint: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  chipRow: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  input: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
    textAlignVertical: 'top',
  },
  counter: {
    fontSize: 11,
    color: colors.muted,
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.muted,
  },
  saveButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.accent,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
