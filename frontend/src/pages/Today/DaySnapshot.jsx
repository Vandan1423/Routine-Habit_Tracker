import { Link } from "react-router-dom";
import { HOME_PATH } from "../../components/shell/navigation";
import { addDays, formatDayShort, formatMonth, weekOf, weeksOf } from "../../lib/dates";
import { tallyOf } from "../../lib/day";
import { WEEK_PATH } from "../../lib/places";
import { HISTORY_PATH } from "../History/historyPaths";
import styles from "./DaySnapshot.module.css";

const fraction = (item) => item?.total ? item.done / item.total : 0;

// The illustration is decorative. The ring and the tile charts use the logged counts.
const Hills = () => (
    <svg aria-hidden="true" className={styles.hills} viewBox="0 0 420 140" preserveAspectRatio="xMaxYMax slice">
        <circle cx="261" cy="81" r="35" fill="#ffce81" />
        <circle cx="261" cy="81" r="46" stroke="#ffce81" strokeOpacity=".33" fill="none" />
        <circle cx="261" cy="81" r="56" stroke="#ffce81" strokeOpacity=".18" fill="none" />
        <path fill="#639685" d="M0 99 70 80 101 92 156 65 187 82 211 74 255 101 312 62 334 70 383 41 420 62V140H0Z" />
        <path fill="#427766" d="M0 95Q93 60 171 100T315 91Q358 69 420 76V140H0Z" />
        <path fill="#295b50" d="M0 100 102 73 145 85 175 80 235 109 287 115 336 93 420 83V140H0Z" />
        <path fill="#123c36" d="M0 111Q84 74 192 117T420 92V140H0Z" />
        <g fill="none" stroke="#163c33" strokeWidth="1.7" strokeLinecap="round">
            <path d="M224 33q5 -2 8 3 2 -5 8 -6M208 46q4 -1 6 2 1 -4 6 -5" />
        </g>
    </svg>
);

const Tile = ({ to, label, active, children }) => (
    <Link to={to} className={styles.tile} aria-current={active ? "page" : undefined}>
        <div className={styles.chart} aria-hidden="true">{children}</div>
        {label}
    </Link>
);

const DaySnapshot = ({ date, day, streak, period, start, month, weekDays, monthDays, totals, ready }) => {
    const percent = Math.round(100 * fraction(totals));
    const inWeek = period === "week";
    const inMonth = period === "month";
    const end = addDays(start, 6);
    const caption = inWeek ? `${formatDayShort(start)} – ${formatDayShort(end)}` : inMonth ? formatMonth(month) : "Today’s progress";
    const series = weekOf(start).map((key) => key === date ? day : tallyOf(weekDays.find((d) => d.date === key)));
    const marks = new Map(monthDays.map((entry) => [entry.date, tallyOf(entry)]));
    marks.set(date, day);
    const cells = weeksOf(month).flat();
    const upcoming = inWeek && start > date;

    return (
        <div className={styles.overview}>
            <section aria-label="Progress" className={styles.snapshot}>
                <Hills />
                <div className={styles.summary} aria-live="polite">
                    <p>{caption}</p>
                    <div className={styles.count}>
                        {upcoming ? "Upcoming" : ready ? (
                            <><strong>{totals.done}</strong><span>of {totals.total} done</span></>
                        ) : "—"}
                    </div>
                    <p className={styles.extra}>
                        {upcoming ? "Weekly schedule" : !ready ? "" : period === "today" ? (
                            <>{day.earned} XP{streak?.current > 0 ? ` · ${streak.current}-day streak` : ` · ${day.left} left`}</>
                        ) : (
                            <>{totals.perfect} perfect {totals.perfect === 1 ? "day" : "days"} · {totals.gained} XP</>
                        )}
                    </p>
                </div>
                <div className={styles.ring} style={{ "--progress": percent + "%" }}>
                    <strong>{ready && !upcoming ? percent + "%" : "—"}</strong>
                </div>
            </section>
            <nav aria-label="Dashboard period" className={styles.tiles}>
                <Tile label="Today" to={HOME_PATH} active={period === "today"}>
                    <div className={styles.sun}>
                        <svg viewBox="0 0 42 28" width="42" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <path d="M11 20a10 10 0 0 1 20 0" fill="currentColor" opacity=".45" />
                            <path d="M11 20a10 10 0 0 1 20 0M3 20h36M9 25h24M21 2v3M8 7l2 2M34 7l-2 2M3 14l3 1M39 14l-3 1"/>
                        </svg>
                    </div>
                </Tile>
                <Tile label="Week" to={WEEK_PATH} active={inWeek}>
                    <div className={styles.bars}>
                        {series.map((entry, i) => (
                            <span key={i}><i style={{ height: fraction(entry) * 100 + "%" }}/></span>
                        ))}
                    </div>
                </Tile>
                <Tile label="Month" to={HISTORY_PATH} active={inMonth}>
                    <div className={styles.matrix}>
                        {cells.map((key, i) => <i key={key ?? i} style={{ opacity: key ? .36 + .64 * fraction(marks.get(key)) : 0 }} />)}
                    </div>
                </Tile>
            </nav>
        </div>
    );
};

export default DaySnapshot;
