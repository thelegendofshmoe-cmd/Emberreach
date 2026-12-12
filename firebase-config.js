// Emberreach friends setup for the GitHub site.
// This Firebase web config turns on friends play off claude.ai. It is not a password:
// the rules in database.rules.json decide who can read and write what.
// Set it back to null to turn friends play off on the GitHub site. Solo play and saves work either way.
window.EMBERREACH_FIREBASE = {
  apiKey: "AIzaSyCdXBOfQYPr1HkzkFSLH3X4u29E4Yz8zi8",
  authDomain: "emberreach-5bd54.firebaseapp.com",
  databaseURL: "https://emberreach-5bd54-default-rtdb.firebaseio.com",
  projectId: "emberreach-5bd54",
  storageBucket: "emberreach-5bd54.firebasestorage.app",
  messagingSenderId: "819738712163",
  appId: "1:819738712163:web:4b099b9b319b6407768056"
};
