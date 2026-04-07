# Habit Flow

Habit Flow is a phone-friendly habit tracker built as a lightweight progressive web app. You can open it in a browser, add it to your home screen, and it will keep your habits in local storage on that device.

## Features

- Add and delete habits
- Mark habits complete for the current day
- Track current streaks and total completions
- See a simple dashboard for today and the last 7 days
- Install it to a phone home screen as a PWA
- Basic offline support through a service worker

## Run it

Because this is a static app, you can serve it with any local web server.

### PowerShell

```powershell
cd C:\Users\User\Documents\Chatgpt,Codex
python -m http.server 8000
```

Then open `http://localhost:8000`.

To use it on your phone, deploy this folder to any static hosting provider or run it on your computer and open it from your phone on the same network.
