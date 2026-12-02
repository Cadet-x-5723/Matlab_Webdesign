export const PROJECT_TITLE =
  "Smart Campus Energy Optimization: Estimation of Electricity Consumption Using Newton’s Divided Difference Interpolation in MATLAB"

export type Member = {
  name: string
  tag: string
  title: string
  copy: string
  initials: string
  hue: number
}

export const TEAM: Member[] = [
  {
    name: "Sreeaansh Bhardwaj",
    tag: "Project Lead & UI Architecture",
    title: "System Integration & Live Estimator",
    copy: "Orchestrated the interactive campus digital twin, synchronized numerical state across sections, and led live model output & peak-shaving validation.",
    initials: "SB",
    hue: 22,
  },
  {
    name: "Sanjay T D",
    tag: "Problem Framing & Energy Analytics",
    title: "Objectives & Outcome Modeling",
    copy: "Defined campus load benchmarks, structured the project objectives and measurable energy-efficiency outcomes, and mapped Time-of-Use tariff savings.",
    initials: "ST",
    hue: 330,
  },
  {
    name: "Sanjay Kumar",
    tag: "Numerical Methods Specialist",
    title: "Newton’s Divided Difference Theory",
    copy: "Formulated the recursive divided-difference framework for unequal intervals, verified manual hand calculations, and documented truncation and Runge boundary behavior.",
    initials: "SK",
    hue: 190,
  },
  {
    name: "Sonu Kumar",
    tag: "Campus Grid & Systems Analyst",
    title: "Smart Campus Load Mapping",
    copy: "Modeled block-wise campus consumption profiles across Academic Halls, Labs, Library, Hostels, and Solar PV to connect interpolation curves to HVAC and load-shifting actions.",
    initials: "SK",
    hue: 270,
  },
  {
    name: "Shivsharan",
    tag: "MATLAB Implementation Engineer",
    title: "Algorithm & Script Engineering",
    copy: "Engineered the vectorized MATLAB divided-difference matrix solver, nested Horner polynomial evaluator, trapezoidal kWh integration, and automated diagnostic plots.",
    initials: "SH",
    hue: 45,
  },
]

export const NAV_ITEMS = ["Home", "Team", "Objectives", "Outcomes", "Method", "Application", "MATLAB", "Output"] as const
export const NAV_TARGETS: Record<string, string> = {
  Home: "hero",
  Objectives: "objectives",
  Outcomes: "outcomes",
  Method: "method",
  Application: "application",
  MATLAB: "matlab",
  Output: "output",
}

export const OBJECTIVES = [
  {
    n: "01",
    title: "Model Unequal-Interval Consumption",
    body: "Construct an exact interpolating polynomial P_{n-1}(t) from non-uniformly spaced campus electricity readings without discarding or resampling real meter data.",
  },
  {
    n: "02",
    title: "Automate Computation in MATLAB",
    body: "Implement a scalable, general-purpose MATLAB script that builds the divided-difference matrix for any dataset size n and evaluates arbitrary target timestamps in O(n) via Horner’s nested scheme.",
  },
  {
    n: "03",
    title: "Identify Unmeasured Peak Windows",
    body: "Reconstruct continuous 24-hour demand curves to pinpoint hidden midday load peaks (e.g., 452.80 kW at 14:03 IST) occurring between discrete meter readings.",
  },
  {
    n: "04",
    title: "Quantify Peak-Shaving Opportunities",
    body: "Integrate the interpolated curve above a 380 kW demand cap to estimate shiftable energy (kWh) and actionable Time-of-Use tariff reductions.",
  },
]

export const ZONES = [
  {
    name: "Academic Block (CSE & Lecture Halls)",
    short: "Academic Block",
    window: [9, 16] as [number, number],
    label: "Peak Window: 09:00–16:00",
    body: "High daytime lighting, projector, and HVAC draw. Pre-cooling classrooms before 10:30 trims the midday surge.",
  },
  {
    name: "Engineering Labs & Workshops",
    short: "Labs & Workshops",
    window: [10, 15.5] as [number, number],
    label: "Peak Window: 10:00–15:30",
    body: "Heavy inductive loads from machining rigs, server racks, and compute labs. Staggering batch lab slots flattens demand spikes.",
  },
  {
    name: "Central Library & Server Core",
    short: "Library & Server Core",
    window: [16, 22] as [number, number],
    label: "Peak Window: 16:00–22:00",
    body: "Continuous baseload (24/7 servers) plus an evening study surge that bridges daytime academics and night hostels.",
  },
  {
    name: "Student Hostels",
    short: "Student Hostels",
    window: [19, 23.5] as [number, number],
    label: "Peak Window: 19:00–23:30",
    body: "Minimal midday draw followed by steep evening lighting, water-heating, and personal electronics demand.",
  },
  {
    name: "Substation & Rooftop Solar PV",
    short: "Substation & Solar PV",
    window: [10.5, 14.5] as [number, number],
    label: "Generation Peak: 10:30–14:30",
    body: "Offsets midday transformer stress; comparing P₅(t) against solar output reveals net grid import and battery dispatch timing.",
  },
]

export const MATLAB_CODE = `clear; clc; close all;
% 1. Unequally Spaced Campus Smart-Meter Readings
t = [1, 5.5, 9, 13, 18, 23.5];        % Time of day (hours, 24h format)
E = [112, 148, 315, 446, 362, 145];   % Measured electricity load (kW)
t_query = 13.50;                      % Target estimation time (hours)
peak_cap = 380;                       % Peak-shaving threshold (kW)
n = length(t);
if n ~= length(E) || n < 2
    error('Input vectors t and E must have equal length >= 2.');
end
% 2. Build Newton's Divided Difference Table
DD = zeros(n, n);
DD(:, 1) = E(:);
for j = 2:n
    for i = 1:(n - j + 1)
        DD(i, j) = (DD(i + 1, j - 1) - DD(i, j - 1)) / (t(i + j - 1) - t(i));
    end
end
b = DD(1, :); % Leading diagonal coefficients
fprintf('--- Newton Divided Difference Table ---\\n');
disp(DD);
% 3. Nested Horner Evaluation of P_{n-1}(t_val)
eval_newton = @(tq) arrayfun(@(x) evaluate_poly(t, b, x), tq);
E_est = eval_newton(t_query);
if t_query < min(t) || t_query > max(t)
    warning('Query time %.2f h is outside [%.2f, %.2f] h (Extrapolation).', t_query, min(t), max(t));
end
fprintf('Estimated Campus Load at t = %.2f h: %.2f kW\\n', t_query, E_est);
% 4. Continuous Load Profile & Peak-Shaving Savings Analysis
t_fine = linspace(min(t), max(t), 400);
E_fine = eval_newton(t_fine);
daily_kWh  = trapz(t_fine, max(0, E_fine));
excess_kWh = trapz(t_fine, max(0, E_fine - peak_cap));
[max_kW, idx_max] = max(E_fine);
fprintf('Interpolated Peak: %.2f kW at %.2f h\\n', max_kW, t_fine(idx_max));
fprintf('Daily Energy: %.1f kWh | Shiftable Excess (>%d kW): %.1f kWh\\n', daily_kWh, peak_cap, excess_kWh);
% 5. Visualization
figure('Color', [0.02 0.03 0.04], 'Name', 'Smart Campus Energy Optimization');
plot(t_fine, E_fine, 'Color', [0.96 0.73 0.44], 'LineWidth', 2.2); hold on;
plot(t, E, 'o', 'MarkerFaceColor', [0.96 0.94 0.89], 'MarkerEdgeColor', 'k', 'MarkerSize', 7);
plot(t_query, E_est, 'p', 'MarkerFaceColor', [0.91 0.44 0.32], 'MarkerSize', 12);
yline(peak_cap, '--', sprintf('Peak Cap (%d kW)', peak_cap), 'Color', [0.91 0.44 0.32]);
grid on; xlabel('Time of Day (Hours)'); ylabel('Electricity Load (kW)');
title('Smart Campus Load Estimation — Newton''s Divided Difference');
legend('Interpolated Curve P_5(t)', 'Measured Nodes', 'Query Estimate', 'Location', 'best');
set(gca, 'Color', [0.04 0.06 0.09], 'XColor', [0.96 0.94 0.89], 'YColor', [0.96 0.94 0.89]);
function val = evaluate_poly(t_nodes, coeffs, x)
    m = length(coeffs);
    val = coeffs(m);
    for k = (m - 1):-1:1
        val = val * (x - t_nodes(k)) + coeffs(k);
    end
end
`

export const CODE_BLOCKS = [
  {
    title: "Block 1 · Input & Validation",
    body: "Defines unequal-interval vectors t and E, query hour t_query, and peak_cap, asserting equal vector lengths and n >= 2.",
    lines: [[1, 10]] as [number, number][],
  },
  {
    title: "Block 2 · Divided Difference Matrix",
    body: "Allocates an n × n matrix DD, seeds column 1 with E, and fills higher orders via nested loops; extracts leading diagonal b = DD(1, :).",
    lines: [[11, 21]] as [number, number][],
  },
  {
    title: "Block 3 · Horner Evaluation & Extrapolation Guard",
    body: "Evaluates P_{n-1}(t*) backward from b(n) down to b(1) for numerical stability and emits a warning() if t_query falls outside [min(t), max(t)].",
    lines: [[22, 28], [47, 53]] as [number, number][],
  },
  {
    title: "Block 4 · Trapezoidal Integration & Dark-Theme Plot",
    body: "Samples 400 continuous points, computes daily kWh and shiftable excess above peak_cap via trapz(), and renders the publication-ready MATLAB curve.",
    lines: [[29, 46]] as [number, number][],
  },
]

export const DD_TABLE: (string | null)[][] = [
  ["1.0", "112.00", "8.0000", "4.9643", "-0.5800", "0.017596", "0.000481"],
  ["5.5", "148.00", "47.7143", "-1.9952", "-0.2808", "0.028429", null],
  ["9.0", "315.00", "32.7500", "-5.5056", "0.2309", null, null],
  ["13.0", "446.00", "-16.8000", "-2.1576", null, null, null],
  ["18.0", "362.00", "-39.4545", null, null, null, null],
  ["23.5", "145.00", null, null, null, null, null],
]

export const SAMPLES = [
  { label: "07:30 IST (7.5h)", t: 7.5, kw: "241.19", note: "Morning ramp-up" },
  { label: "11:30 IST (11.5h)", t: 11.5, kw: "413.99", note: "Peak threshold crossed" },
  { label: "13:30 IST (13.5h)", t: 13.5, kw: "450.92", note: "Near maximum demand" },
  { label: "14:02 IST (14.03h)", t: 14.03, kw: "452.80", note: "Computed Global Peak" },
  { label: "15:30 IST (15.5h)", t: 15.5, kw: "439.83", note: "Sustained lab/HVAC load" },
  { label: "00:00 IST (0.0h · Extrapolation Demo)", t: 0, kw: "165.76", note: "Triggers boundary warning outside [1.0, 23.5]" },
]
