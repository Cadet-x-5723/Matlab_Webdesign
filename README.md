# Smart Campus Energy Optimization

An interactive React presentation of a MATLAB-based smart-campus energy optimization model. Team Astra uses Newton's divided-difference interpolation to estimate electricity load between uneven smart-meter readings, identify hidden peak demand, and demonstrate peak-shaving opportunities.

**Department:** Computer Science & Engineering, Atria Institute of Technology, Bengaluru (VTU)

## Features

- Smooth, section-based navigation with Lenis
- Live Newton divided-difference interpolation
- Editable campus meter readings and peak-demand threshold
- Real-time estimated load, peak window, daily energy, and modeled savings
- MATLAB implementation with copy and download controls
- Interactive campus-zone load analysis
- Divided-difference and coefficient tables
- Animated team profile overlay
- Responsive desktop and mobile layouts
- Reduced-motion support
- Single-file production build support

## Model

The website presents an unequal-interval dataset containing six campus readings:

| Time (hours) | Load (kW) |
|---:|---:|
| 1.0 | 112 |
| 5.5 | 148 |
| 9.0 | 315 |
| 13.0 | 446 |
| 18.0 | 362 |
| 23.5 | 145 |

The TypeScript implementation:

1. Builds the divided-difference table in `src/lib/newton.ts`
2. Evaluates the Newton polynomial with Horner's nested scheme
3. Samples 400 points across the measured time range
4. Estimates the global peak and energy above a configurable 380 kW cap
5. Uses trapezoidal integration for daily kWh and shiftable excess energy
6. Flags query values outside the measured range as extrapolation

The original MATLAB script is embedded in `src/lib/content.ts`. It can be copied or downloaded from the MATLAB section of the website.

## Technology Stack

- React 19
- TypeScript
- Vite 7
- Tailwind CSS 4
- Three.js
- Lenis smooth scrolling
- Lucide React
- `vite-plugin-singlefile`

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm

### Installation

```powershell
cd "C:\Users\SREEAANSH BHARDWAJ\Desktop\astra\smart-campus-energy-website"
npm install
```

### Development Server

```powershell
npm run dev
```

Open the local URL displayed by Vite.

### Production Build

```powershell
npm run build
npm run preview
```

The Vite configuration packages application assets into one HTML file in `dist/`.

## Project Structure

```text
src/
  App.tsx                  Application shell and section navigation
  main.tsx                 React entry point
  index.css                Tailwind theme and global visual styles
  assets/team/             Team photographs
  components/
    Hero.tsx               Opening presentation
    SiteHeader.tsx         Navigation
    TeamOverlay.tsx        Team profiles
    LoadChart.tsx          SVG interpolated load chart
    ChromeBackdrop.tsx     Decorative page backdrop
    sections/              Objectives, outcomes, method, application, MATLAB, and output
    ui/                    Reusable visual components
  lib/
    content.ts             Project content and MATLAB source
    newton.ts              Divided-difference and numerical analysis logic
  valley/                  Valley and shader support
  utils/                   Shared utility functions
```

## Live Workbench

The output section provides a live numerical workbench:

- Move the query-time slider from 0 to 24 hours
- Move the peak-cap slider from 200 to 460 kW
- Edit any of the six meter readings
- Reset all values to the reference dataset
- Click a sample timestamp to apply it as the query
- Observe extrapolation warnings and recalculated savings

The workbench is a browser-side model and does not require a backend or database.

## MATLAB Script

The downloadable script:

- Validates the input vectors
- Builds an `n x n` divided-difference matrix
- Extracts the leading Newton coefficients
- Evaluates a target time through Horner's nested scheme
- Samples a continuous 400-point load profile
- Calculates daily kWh and excess energy above the peak cap
- Generates a MATLAB plot

Save the downloaded file with a `.m` extension and run it in MATLAB.

## Team Astra

- Sreeaansh Bhardwaj - Project Lead & UI Architecture
- Sanjay T D - Problem Framing & Energy Analytics
- Sanjay Kumar - Numerical Methods Specialist
- Sonu Kumar - Campus Grid & Systems Analyst
- Shivsharan - MATLAB Implementation Engineer
