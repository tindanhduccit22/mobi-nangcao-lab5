const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

// Send FCM push notification when a user creates a new note
exports.notifyOnNewNote = onDocumentCreated('notes/{noteId}', async event => {
  const note = event.data?.data();
  if (!note?.userId) return;

  const userDoc = await db.collection('users').doc(note.userId).get();
  const fcmToken = userDoc.data()?.fcmToken;
  if (!fcmToken) return;

  try {
    await admin.messaging().send({
      token: fcmToken,
      notification: {
        title: 'New Note Added',
        body: note.title || 'Your note was saved.',
      },
      data: {
        type: 'new_note',
        noteId: event.params.noteId,
      },
      android: {
        priority: 'high',
      },
    });
  } catch (err) {
    console.error('Failed to send new note notification:', err);
  }
});

// Check Firestore every minute for due reminders and send FCM notifications
exports.sendDueReminders = onSchedule('every 1 minutes', async () => {
  const now = admin.firestore.Timestamp.now();

  const dueSnap = await db
    .collection('notes')
    .where('reminderSent', '==', false)
    .where('reminderTime', '<=', now)
    .get();

  if (dueSnap.empty) return;

  const tasks = dueSnap.docs.map(async noteDoc => {
    const note = noteDoc.data();
    if (!note.userId || !note.reminderTime) return;

    const userDoc = await db.collection('users').doc(note.userId).get();
    const fcmToken = userDoc.data()?.fcmToken;

    if (fcmToken) {
      try {
        await admin.messaging().send({
          token: fcmToken,
          notification: {
            title: `Reminder: ${note.title || 'Note'}`,
            body: note.content || 'Your scheduled note reminder is due.',
          },
          data: {
            type: 'reminder',
            noteId: noteDoc.id,
          },
          android: {
            priority: 'high',
          },
        });
      } catch (err) {
        console.error(`Failed to send reminder for note ${noteDoc.id}:`, err);
      }
    }

    await noteDoc.ref.update({ reminderSent: true });
  });

  await Promise.all(tasks);
});
