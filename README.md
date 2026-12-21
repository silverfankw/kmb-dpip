
<a href="https://silverfankw.github.io/kmb-dpip/"><img src="https://img.shields.io/badge/Click_for_Project_Demo-blue?logo=googlechrome&logoColor=white&style=for-the-badge" alt="Button" /></a>


## Introduction
🚏 This project aims to simulate KMB Dynamic Passenger Information Panel (DPIP), displaying route destination and bus stops name.

👀 You can refer to the HK Bus Fandom article here for more detail: https://hkbus.fandom.com/wiki/%E5%8B%95%E6%85%8B%E5%B7%B4%E5%A3%AB%E7%AB%99%E9%A1%AF%E7%A4%BA%E5%B1%8F

This project is developed by React + Vite, Redux, Tailwind CSS v4, Radix UI & Three.js.

## Versions

<ins>**Version 4</ins>🆕✨**
- Added features:
  1. Interactive 3D KMB Enviro500 MMC bus compartment with Lower Deck and Upper Deck viewpoints (pan, tilt, and scroll zoom).
  2. Synchronized 128×16 amber LED dot-matrix stop display (with 5×7 English and 8×16 Chinese half-width fonts) across both decks.
  3. Route type filter bar, updated stop name separator/phase logic (`|` wrap and `>` phase cycling), and custom route enhancements.
  4. Compact single-row desktop footer with keyboard & mouse shortcuts and non-overlapping floating control panel.

<ins>**Version 3</ins>**
- Added features:
  1. Added KMB Wide mode and resizable monitors.
  2. Added mobile route-search keypad and CTB display.
  3. Added saved sessions, bilingual heading cycles and theme switching.
  4. Refined stop-name sizing, spacing, truncation and rail indicators.
- Improved rendering, search, data loading and lazy loading.
<img width="676" height="627" alt="image" src="https://github.com/user-attachments/assets/c4fd67c3-9a0f-42b7-b95d-9643e38550e9" />

<ins>**Version 2</ins>**
- Added features:
  1. A comprehensive, detailed bus stop progress bar, displaying more stop information in main panel
  2. Traditional compact bus stop progress bar & the new detailed bus stop progress bar will take turn switching display in preset interval
  3. Fullscreen mode (while keyboard shortcut navigation is available at the same time)
  4. Reorganize UI component Layout
- Code refactor to improve performance, readability and project structure
  
![image](https://github.com/user-attachments/assets/418d7a1b-e12f-4aa9-849d-cdd6aefee50c)


<ins>**Version 1.1**</ins>
- Added features:
  1. Enable hold handrail or door closing notification messages
  2. Customizable driver information
- Code revamp, Refactor all CSS to tailwind classes, Compatible responsive design in each element
  
![{A0508B16-F659-4249-A131-045E6F6AFF96}](https://github.com/user-attachments/assets/f93b9e7e-48d1-42f6-8ac7-a6a46e19a385)


<ins>**Version 1**</ins> 
- Basic function (Searchable route, navigate between next stop and previous stop, restart from first bus stop, switch route bound)
  
![kmb-dpip-preview](https://github.com/silverfankw/kmb-dpip/assets/36290205/5ebe8197-7bc4-4733-90ae-05605996ab06)
