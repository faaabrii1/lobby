# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Electron desktop app for Windows; the UI is HTML/CSS/JS rendered in a frameless window.)

## Users

The owner and their friends: young PC gamers who play across several stores (Steam, Epic/Fortnite, Xbox/Minecraft, Roblox). They open Lobby to pick what to play quickly, and to see their games in one place instead of opening each store.

## Product Purpose

Lobby is a unified game launcher. It detects installed games from Steam, Epic Games, EA, Rockstar, Ubisoft, Xbox and Roblox automatically, lets users add any .exe by hand, and launches each game through its original store so the store downloads updates before the game starts. Success: everything installed shows up with art, one click to play, and it feels nicer than the stores' own launchers.

## Positioning

One place for every store, with zero setup: art, logos and backgrounds appear automatically for every game, and Lobby updates itself silently from GitHub Releases.

## Operating Context

- Desktop, Windows 11, mouse and keyboard, usually 1280–1920 px wide windows; resizable down to 940×600.
- Opened right before playing; sessions are short (find game → play). Also browsed casually.
- Each friend installs the same .exe from https://github.com/faaabrii1/lobby/releases/latest; data is per-PC in %APPDATA%\Lobby.

## Capabilities and Constraints

- Detection: Steam (appmanifests, libraryfolders), Epic (manifests, LauncherInstalled.dat, folder fallback), EA/Rockstar/Ubisoft (registry), Xbox (Appx packages with MicrosoftGame.config), Roblox (local versions).
- Launch via store protocol/launcher (steam://, com.epicgames.launcher://, uplay://, shell:AppsFolder, exe). Updates are delegated to each store.
- Steam "update pending" flag from appmanifest StateFlags.
- Art: Steam CDN (portrait, hero, logo), Steam store API fallback, SteamGridDB (built-in key) for everything else; user can pick a cover from SteamGridDB or a local image.
- Library features: search, favorites, recents, store filter, sort, rename, hide, manual .exe with launch args, backup/restore to a .lobby file, settings (theme, accent, card size, ambient background, minimize on play).
- Game detail view (requested): a large page per game with real information — description and metadata, and real achievements/stats where a source exists. Never invent numbers; show nothing (or say it's unavailable) when no real source exists.
- Self-update via electron-updater + GitHub Releases (silent install from 1.0.4).

## Brand Commitments

- Name: Lobby. App icon: rounded square with a white play triangle (src/assets/icon.png).
- Voice: Spanish, rioplatense "vos" ("Elegí", "Tocá", "Agregalo"), casual and short.
- Store names and logos are shown to identify where each game comes from.

## Evidence on Hand

- Real detected library on the owner's PC: 11 Steam games, Fortnite (Epic), Minecraft Launcher and Content Warning (Xbox), Roblox.
- No testimonials, user counts or ratings exist; do not fabricate any.

## Product Principles

1. Zero setup: everything should appear and look right without configuration.
2. Play is always one click away, from anywhere.
3. Real data only — no placeholder stats or invented achievements.
4. The store stays in charge of updates; Lobby never fights it.
5. Personal: each player can make the library look like theirs.
