import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { getAuth } from '@react-native-firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from '@react-native-firebase/firestore';

const auth = getAuth();
const db = getFirestore();

export default function NoteDetailScreen({ navigation, route }) {
  const existingNote = route.params?.note || null;
  const user = auth.currentUser;

  const [title, setTitle] = useState(existingNote?.title || '');
  const [content, setContent] = useState(existingNote?.content || '');
  const [reminderDate, setReminderDate] = useState(
    existingNote?.reminderMillis ? new Date(existingNote.reminderMillis) : null,
  );
  const [pickerMode, setPickerMode] = useState(null); // 'date' | 'time' | null
  const [saving, setSaving] = useState(false);

  const setQuickReminder = minutes => {
    setReminderDate(new Date(Date.now() + minutes * 60 * 1000));
  };

  const handlePickerChange = (event, selectedDate) => {
    const currentMode = pickerMode;
    setPickerMode(null);

    if (event.type === 'dismissed' || !selectedDate) return;

    const base = reminderDate ? new Date(reminderDate) : new Date();
    if (currentMode === 'date') {
      base.setFullYear(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
      );
    } else if (currentMode === 'time') {
      base.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
    }
    setReminderDate(base);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Note title is required.');
      return;
    }

    setSaving(true);
    try {
      const reminderTimestamp = reminderDate
        ? Timestamp.fromDate(reminderDate)
        : null;

      if (existingNote) {
        const reminderChanged =
          (existingNote.reminderMillis || null) !==
          (reminderDate ? reminderDate.getTime() : null);

        await updateDoc(doc(db, 'notes', existingNote.id), {
          title: title.trim(),
          content: content.trim(),
          reminderTime: reminderTimestamp,
          reminderSent: reminderChanged ? false : existingNote.reminderSent,
        });
      } else {
        await addDoc(collection(db, 'notes'), {
          title: title.trim(),
          content: content.trim(),
          userId: user.uid,
          reminderTime: reminderTimestamp,
          reminderSent: false,
          createdAt: serverTimestamp(),
        });
      }

      navigation.goBack();
    } catch (error) {
      Alert.alert('Save Error', error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!existingNote) return;

    Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDoc(doc(db, 'notes', existingNote.id));
            navigation.goBack();
          } catch (error) {
            Alert.alert('Delete Error', error.message);
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Title</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter note title"
        placeholderTextColor="#888"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Content</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Write your note..."
        placeholderTextColor="#888"
        multiline
        textAlignVertical="top"
        value={content}
        onChangeText={setContent}
      />

      <View style={styles.reminderBox}>
        <Text style={styles.label}>Reminder</Text>
        <Text style={styles.reminderValue}>
          {reminderDate ? reminderDate.toLocaleString() : 'No reminder set'}
        </Text>

        <View style={styles.row}>
          <Pressable
            onPress={() => setPickerMode('date')}
            style={styles.outlineBtn}>
            <Text style={styles.outlineBtnText}>Pick Date</Text>
          </Pressable>
          <Pressable
            onPress={() => setPickerMode('time')}
            style={styles.outlineBtn}>
            <Text style={styles.outlineBtnText}>Pick Time</Text>
          </Pressable>
          {reminderDate && (
            <Pressable
              onPress={() => setReminderDate(null)}
              style={styles.clearBtn}>
              <Text style={styles.clearBtnText}>Clear</Text>
            </Pressable>
          )}
        </View>

        <Text style={styles.quickLabel}>Quick set:</Text>
        <View style={styles.row}>
          {[1, 5, 15].map(mins => (
            <Pressable
              key={mins}
              onPress={() => setQuickReminder(mins)}
              style={styles.quickBtn}>
              <Text style={styles.quickBtnText}>+{mins} min</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {pickerMode && (
        <DateTimePicker
          value={reminderDate || new Date()}
          mode={pickerMode}
          is24Hour
          onChange={handlePickerChange}
        />
      )}

      <Pressable
        onPress={handleSave}
        disabled={saving}
        style={styles.saveBtn}>
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.saveBtnText}>
            {existingNote ? 'Update Note' : 'Save Note'}
          </Text>
        )}
      </Pressable>

      {existingNote && (
        <Pressable onPress={handleDelete} style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>Delete Note</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#222',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111',
    marginBottom: 14,
  },
  textArea: {
    minHeight: 110,
  },
  reminderBox: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#FAFAFA',
    marginBottom: 20,
  },
  reminderValue: {
    fontSize: 13,
    color: '#B45309',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111',
  },
  clearBtn: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FEF2F2',
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#DC2626',
  },
  quickLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 12,
    marginBottom: 6,
  },
  quickBtn: {
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  saveBtn: {
    backgroundColor: '#F394EB',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  deleteBtn: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  deleteBtnText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
  },
});
