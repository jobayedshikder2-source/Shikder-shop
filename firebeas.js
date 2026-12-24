<script type="module">
  // Import the functions you need from the SDKs you need
    import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
      import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";
        // TODO: Add SDKs for Firebase products that you want to use
          // https://firebase.google.com/docs/web/setup#available-libraries

            // Your web app's Firebase configuration
              // For Firebase JS SDK v7.20.0 and later, measurementId is optional
                const firebaseConfig = {
                    apiKey: "AIzaSyBaHpS59-69CIYeKtrXm6-sI-EYIvzv9F4",
                        authDomain: "shikder-shop1.firebaseapp.com",
                            projectId: "shikder-shop1",
                                storageBucket: "shikder-shop1.firebasestorage.app",
                                    messagingSenderId: "693904658080",
                                        appId: "1:693904658080:web:b097eaa274db4d47d383c5",
                                            measurementId: "G-5ZP92WXBHF"
                                              };

                                                // Initialize Firebase
                                                  const app = initializeApp(firebaseConfig);
                                                    const analytics = getAnalytics(app);
                                                    </script>