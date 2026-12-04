# TaskFlow – Smart Mobile Task Manager App

**TaskFlow** is a modern, offline-first mobile task management application built with **React Native**, **Expo**, and **JavaScript (ES6+)**. It demonstrates clean mobile architecture, React Navigation, REST API integration with Axios, and local persistence using AsyncStorage.

---

## Key Features

- **Animated Splash Screen**: Branded startup screen while restoring the user's local session.
- **Local Authentication**: Login, Registration, and Forgot Password screens with email/password validation, show/hide password toggle, error handling, and a one-tap Demo Account (`demo@taskflow.app` / `password123`).
- **Home Dashboard**: Personalized greeting, completion progress bar, 2x2 task statistics (Total, Completed, Pending, Overdue), Today's Tasks, Upcoming Tasks, pull-to-refresh sync, and a Floating Action Button (FAB).
- **Complete Task CRUD**: Create, View, Edit, Toggle Status, and Delete tasks (with confirmation dialog), including title, description, due date presets (`Today`, `Tomorrow`, `In 3 Days`, `Next Week`, or `YYYY-MM-DD`), priority (`Low`, `Medium`, `High`), and category (`Personal`, `Work`, `Study`, `Shopping`, `Other`).
- **Search, Filter & Sort**: Search by title/description, filter by category/priority/status, sort by due date, and view separated **Pending** and **Completed** sections inside a `FlatList`.
- **REST API Integration**: Real `GET`, `POST`, `PATCH`, and `DELETE` requests via Axios against [JSONPlaceholder](https://jsonplaceholder.typicode.com/), with error normalization and empty-response handling.
- **Offline-First Persistence**: All user sessions, tasks, and settings are persisted locally with `AsyncStorage` and monitored in real time with `@react-native-community/netinfo`.
- **Profile & Settings**: User stats, completion rate, app preferences, manual API refresh, clear completed tasks, and logout.

---

## Tech Stack

- **Framework**: React Native (`0.88.1`) + Expo (`~58.1.1`)
- **Language**: JavaScript (ES6+)
- **State Management**: React Context API + Hooks (`useState`, `useEffect`, `useContext`, `useCallback`, `useMemo`)
- **Navigation**: React Navigation (`@react-navigation/native-stack`, `@react-navigation/bottom-tabs`)
- **Networking**: Axios + `@react-native-community/netinfo`
- **Storage**: `@react-native-async-storage/async-storage`
- **Icons**: `@expo/vector-icons` (`Ionicons`)

---

## Project Structure

```text
├── App.js
├── app.json
├── eas.json
├── package.json
├── assets/
└── src/
    ├── components/         # Reusable UI (TaskCard, StatCard, AppButton, AppInput, etc.)
    ├── constants/          # Theme tokens, categories, priorities, storage keys
    ├── context/            # AuthContext & TaskContext
    ├── hooks/              # useAuth & useTasks custom hooks
    ├── navigation/         # RootNavigator, AuthNavigator, TabNavigator
    ├── screens/            # Splash, Auth screens, Home, Tasks, Add/Edit, Detail, Profile
    ├── services/           # apiService (Axios), authService (local), storageService (AsyncStorage)
    └── utils/              # Date helpers, task filtering/stats, form validators
```

---

## Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- [Expo Go](https://expo.dev/go) installed on your Android phone

### Installation & Running
```bash
git clone https://github.com/Goldisinghyadav/Smart-Mobile-Task-Manager-App.git
cd Smart-Mobile-Task-Manager-App
npm install
npx expo start
```

Scan the QR code in your terminal with **Expo Go** on Android (make sure your phone and computer are on the same Wi-Fi network, or run `npx expo start --tunnel`).

### Demo Credentials
- **Email**: `demo@taskflow.app`
- **Password**: `password123`

---

## Building an Android APK (EAS Build)

`eas.json` is pre-configured with a `preview` profile that outputs an installable `.apk`:

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

---

## Architecture Notes

### REST API vs. Local Persistence
JSONPlaceholder is a public demo REST API—it accepts `POST`, `PATCH`, and `DELETE` requests and returns realistic HTTP responses, but it does **not** persist changes on its server. TaskFlow therefore separates `apiService.js` from UI components to demonstrate real HTTP networking while treating `AsyncStorage` (`storageService.js`) as the persistent local source of truth so user data survives app restarts and offline usage.

### Local Authentication Note
`authService.js` implements local device-only authentication stored in `AsyncStorage` for demonstration and offline usability. It is intentionally separated from the UI so it can be swapped for a production backend (e.g., Firebase Auth or a Node/Express JWT API) without modifying screen components.
