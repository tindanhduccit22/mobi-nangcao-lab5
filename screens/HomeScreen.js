import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  FlatList,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAuth, signOut } from '@react-native-firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  query,
  where,
  onSnapshot,
  updateDoc,
  deleteDoc,
  Timestamp,
} from '@react-native-firebase/firestore';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

const auth = getAuth();
const db = getFirestore();

const formatDateTime = timestamp => {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString();
};

export default function HomeScreen({ navigation }) {
  const user = auth.currentUser;
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    if (!user) return;

    // Only load notes belonging to the logged-in user
    const q = query(collection(db, 'notes'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(
      q,
      snapshot => {
        const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort(
          (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0),
        );
        setNotes(list);
      },
      err => {
        console.log('Firestore listener error:', err);
      },
    );

    return () => unsubscribe();
  }, [user]);

  const upcomingReminders = notes
    .filter(item => item.reminderTime && !item.reminderSent)
    .sort((a, b) => a.reminderTime.toMillis() - b.reminderTime.toMillis());

  const handleOpenNote = item => {
    navigation.navigate('NoteDetail', {
      note: {
        id: item.id,
        title: item.title || '',
        content: item.content || '',
        reminderMillis: item.reminderTime ? item.reminderTime.toMillis() : null,
        reminderSent: !!item.reminderSent,
      },
    });
  };

  const handleDeleteNote = noteId => {
    Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDoc(doc(db, 'notes', noteId));
          } catch (error) {
            Alert.alert('Delete Error', error.message);
          }
        },
      },
    ]);
  };

  const handleSnoozeReminder = async noteId => {
    try {
      const snoozeDate = new Date(Date.now() + 5 * 60 * 1000);
      await updateDoc(doc(db, 'notes', noteId), {
        reminderTime: Timestamp.fromDate(snoozeDate),
        reminderSent: false,
      });
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleDismissReminder = async noteId => {
    try {
      await updateDoc(doc(db, 'notes', noteId), {
        reminderTime: null,
        reminderSent: false,
      });
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleLogout = async () => {
    try {
      await GoogleSignin.signOut().catch(() => {});
      await signOut(auth);
    } catch (error) {
      Alert.alert('Logout Error', error.message);
    }
  };

  const renderHeader = () => (
    <View>
      <Pressable
        onPress={() => navigation.navigate('NoteDetail')}
        style={styles.addBtn}>
        <Text style={styles.addBtnText}>+ Add New Note</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>
        Upcoming Reminders ({upcomingReminders.length})
      </Text>

      {upcomingReminders.length === 0 ? (
        <Text style={styles.emptySmall}>No upcoming reminders.</Text>
      ) : (
        upcomingReminders.map(item => (
          <View key={item.id} style={styles.reminderCard}>
            <Pressable
              style={styles.reminderInfo}
              onPress={() => handleOpenNote(item)}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.reminderTime}>
                Due: {formatDateTime(item.reminderTime)}
              </Text>
            </Pressable>
            <View style={styles.reminderActions}>
              <Pressable
                onPress={() => handleSnoozeReminder(item.id)}
                style={styles.snoozeBtn}>
                <Text style={styles.snoozeText}>+5m</Text>
              </Pressable>
              <Pressable
                onPress={() => handleDismissReminder(item.id)}
                style={styles.dismissBtn}>
                <Text style={styles.dismissText}>Dismiss</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>All Notes ({notes.length})</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.heading}>My Notes</Text>
          <Text style={styles.userEmail} numberOfLines={1}>
            {user?.email}
          </Text>
        </View>
        <Pressable onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>

      <FlatList
        data={notes}
        keyExtractor={item => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={<Text style={styles.empty}>No notes yet.</Text>}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Pressable
              style={styles.cardBody}
              onPress={() => handleOpenNote(item)}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {!!item.content && (
                <Text style={styles.cardContent} numberOfLines={2}>
                  {item.content}
                </Text>
              )}
              {item.reminderTime && (
                <Text style={styles.reminderBadge}>
                  {item.reminderSent ? 'Reminded: ' : 'Reminder: '}
                  {formatDateTime(item.reminderTime)}
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={() => handleDeleteNote(item.id)}
              style={styles.delBtn}>
              <Text style={styles.delText}>Delete</Text>
            </Pressable>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111',
  },
  userEmail: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 6,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111',
  },
  listContent: {
    paddingTop: 14,
    paddingBottom: 24,
  },
  addBtn: {
    backgroundColor: '#F394EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  addBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#222',
    marginBottom: 8,
    marginTop: 4,
  },
  emptySmall: {
    fontSize: 13,
    color: '#888',
    marginBottom: 14,
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    marginBottom: 8,
  },
  reminderInfo: {
    flex: 1,
    marginRight: 8,
  },
  reminderTime: {
    fontSize: 12,
    color: '#B45309',
    marginTop: 3,
  },
  reminderActions: {
    flexDirection: 'row',
    gap: 6,
  },
  snoozeBtn: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  snoozeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  dismissBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  dismissText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#555',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    marginBottom: 8,
  },
  cardBody: {
    flex: 1,
    marginRight: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111',
  },
  cardContent: {
    fontSize: 13,
    color: '#555',
    marginTop: 2,
  },
  reminderBadge: {
    fontSize: 11,
    color: '#B45309',
    marginTop: 4,
  },
  delBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  delText: {
    color: '#DC2626',
    fontWeight: '600',
    fontSize: 13,
  },
  empty: {
    textAlign: 'center',
    color: '#888',
    marginTop: 24,
  },
});
