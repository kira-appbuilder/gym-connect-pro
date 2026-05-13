import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, query, where, getDocs, addDoc, serverTimestamp, onSnapshot, orderBy, limit } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Auth functions
export const signInAnonymousUser = async () => {
  try {
    const result = await signInAnonymously(auth);
    return result.user;
  } catch (error) {
    throw error;
  }
};

export const createUser = async (email, password) => {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    return result.user;
  } catch (error) {
    throw error;
  }
};

export const signInUser = async (email, password) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    return result.user;
  } catch (error) {
    throw error;
  }
};

export const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};

// User profile functions
export const createUserProfile = async (userId, profileData) => {
  try {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, {
      ...profileData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    throw error;
  }
};

export const getUserProfile = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    return userSnap.exists() ? { id: userSnap.id, ...userSnap.data() } : null;
  } catch (error) {
    throw error;
  }
};

export const updateUserProfile = async (userId, updateData) => {
  try {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, {
      ...updateData,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    throw error;
  }
};

// Buddy matching functions
export const findPotentialBuddies = async (userId, userProfile) => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(
      usersRef,
      where('gymLocation', '==', userProfile.gymLocation),
      where('isActive', '==', true),
      limit(20)
    );
    const querySnapshot = await getDocs(q);
    const buddies = [];
    
    querySnapshot.forEach((doc) => {
      if (doc.id !== userId) {
        buddies.push({ id: doc.id, ...doc.data() });
      }
    });
    
    return buddies;
  } catch (error) {
    throw error;
  }
};

// Ice breaker functions
export const getTodaysIceBreakers = async () => {
  try {
    const iceBreakersRef = collection(db, 'iceBreakers');
    const q = query(iceBreakersRef, where('isActive', '==', true), limit(10));
    const querySnapshot = await getDocs(q);
    const iceBreakers = [];
    
    querySnapshot.forEach((doc) => {
      iceBreakers.push({ id: doc.id, ...doc.data() });
    });
    
    return iceBreakers;
  } catch (error) {
    throw error;
  }
};

// Chat functions
export const createChatRoom = async (participants) => {
  try {
    const chatRoomRef = collection(db, 'chatRooms');
    const chatRoom = await addDoc(chatRoomRef, {
      participants,
      createdAt: serverTimestamp(),
      lastActivity: serverTimestamp()
    });
    return chatRoom.id;
  } catch (error) {
    throw error;
  }
};

export const sendMessage = async (chatRoomId, senderId, message) => {
  try {
    const messagesRef = collection(db, 'chatRooms', chatRoomId, 'messages');
    await addDoc(messagesRef, {
      senderId,
      message,
      timestamp: serverTimestamp()
    });
    
    // Update last activity
    const chatRoomRef = doc(db, 'chatRooms', chatRoomId);
    await setDoc(chatRoomRef, {
      lastActivity: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    throw error;
  }
};

export const subscribeToMessages = (chatRoomId, callback) => {
  const messagesRef = collection(db, 'chatRooms', chatRoomId, 'messages');
  const q = query(messagesRef, orderBy('timestamp', 'asc'));
  
  return onSnapshot(q, (snapshot) => {
    const messages = [];
    snapshot.forEach((doc) => {
      messages.push({ id: doc.id, ...doc.data() });
    });
    callback(messages);
  });
};

// Challenge functions
export const getAvailableChallenges = async () => {
  try {
    const challengesRef = collection(db, 'challenges');
    const q = query(challengesRef, where('isActive', '==', true));
    const querySnapshot = await getDocs(q);
    const challenges = [];
    
    querySnapshot.forEach((doc) => {
      challenges.push({ id: doc.id, ...doc.data() });
    });
    
    return challenges;
  } catch (error) {
    throw error;
  }
};

export const completeChallenge = async (userId, challengeId) => {
  try {
    const completionRef = collection(db, 'challengeCompletions');
    await addDoc(completionRef, {
      userId,
      challengeId,
      completedAt: serverTimestamp()
    });
  } catch (error) {
    throw error;
  }
};