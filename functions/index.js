const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { getFirestore } = require("firebase-admin/firestore");
const { doc, getDoc, setDoc, collection, query, where, getDocs, limit, updateDoc } = require("firebase-admin/firestore");
const admin = require("firebase-admin");
admin.initializeApp();

const db = getFirestore();

const sendExpoPush = async ({ to, title, body, data = {} }) => {
  if (!to) return;

  try {
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to,
        sound: "default",
        title,
        body,
        data,
      }),
    });

    if (!response.ok) {
      console.error("Expo push failed", response.status, await response.text());
    }
  } catch (error) {
    console.error("Expo push error:", error);
  }
};

const getAdminPushTokens = async () => {
  const adminTokens = [];
  const adminSnap = await getDocs(query(
    collection(db, "users"),
    where("role", "==", "admin")
  ));

  adminSnap.docs.forEach((userDoc) => {
    const token = userDoc.data()?.expoPushToken;
    if (token) adminTokens.push(token);
  });

  const localAdmin = await getDoc(doc(db, "users", "admin-local"));
  const localToken = localAdmin.data()?.expoPushToken;
  if (localToken) adminTokens.push(localToken);

  return [...new Set(adminTokens)];
};

exports.sendPushOnMessageCreated = onDocumentCreated("messages/{messageId}", async (event) => {
  const message = event.data?.data();
  if (!message?.text) return;

  const receiverId = message.receiverId;
  const title = message.senderId === "admin"
    ? "Message de l'administrateur"
    : "Nouveau message client";
  const body = String(message.text).slice(0, 160);
  const data = {
    messageId: event.params.messageId,
    chatId: message.chatId || "",
    orderId: message.orderId || "",
  };

  if (receiverId === "admin") {
    const tokens = await getAdminPushTokens();
    await Promise.all(tokens.map((to) => sendExpoPush({ to, title, body, data })));
    return;
  }

  const receiverSnap = await getDoc(doc(db, "users", receiverId));
  const token = receiverSnap.data()?.expoPushToken;
  await sendExpoPush({ to: token, title, body, data });
});

exports.checkAfriCartEligibility = onCall(async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Must be authenticated");

  try {
    const userRef = doc(db, "users", uid);
    let userDoc = await getDoc(userRef);
    
    if (!userDoc.exists) {
      // Get or Create: Initialize user document
      const referralCode = Math.random().toString(36).substring(2,10).toUpperCase();
      await setDoc(userRef, {
        pointsAfriCart: 0,
        parrainagesValides: 0,
        codeParrainage: referralCode,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      
      console.log(`Created user document for uid: ${uid}`);
      return { eligible: false, pointsAfriCart: 0, parrainagesValides: 0, created: true };
    }
    const user = userDoc.data();
    const referralCode = user.codeParrainage || user.referralCode;
    if (!referralCode) return { eligible: false, points: 0, qualifiedReferrals: 0 };

    // Get referrals
    const referralsSnapshot = await getDocs(query(
      collection(db, "users"),
      where("referredBy", "==", referralCode)
    ));
    const referralUids = referralsSnapshot.docs.map(doc => doc.id);

    // Count qualified (have ≥1 'payée' order)
    let qualifiedCount = 0;
    for (const refUid of referralUids) {
      const ordersSnapshot = await getDocs(query(
        collection(db, "orders"),
        where("userId", "==", refUid),
        where("status", "==", "payée"),
        limit(1)
      ));
      if (!ordersSnapshot.empty) qualifiedCount++;
    }

    const eligible = qualifiedCount >= 10;
    const newPoints = eligible ? 5000 : 0;

    if (eligible && (user.pointsAfriCart || 0) < 5000) {
      await updateDoc(doc(db, "users", uid), { pointsAfriCart: 5000 });
      return { eligible: true, pointsAfriCart: 5000, parrainagesValides: qualifiedCount, updated: true };
    }

    return { eligible, pointsAfriCart: user.pointsAfriCart || 0, parrainagesValides: qualifiedCount };
  } catch (error) {
    console.error('AfriCart eligibility check error:', error);
    throw new HttpsError("internal", "Eligibility check failed");
  }
});
