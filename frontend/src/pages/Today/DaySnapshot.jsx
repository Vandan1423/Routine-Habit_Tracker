import { Link } from "react-router-dom";
import { weekOf, weekdayOf } from "../../lib/dates";
import { tallyOf } from "../../lib/day";
import { weekdayName } from "../../lib/week";
import styles from "./DaySnapshot.module.css";

const DaySnapshot = ({ date, day, week, streak, message }) => {
    const percent = day.total ? Math.round(100 * day.done / day.total) : 0;
    const streakLabel = streak?.current ? `${streak.current}-day streak` : streak?.best ? `Best · ${streak.best}d` : null;
    return (
        <section aria-label="Daily progress" className={styles.snapshot}>
            <div className={styles.grid}>
                <div className={styles.today} aria-live="polite">
                    <div className={styles.ring} style={{ "--progress": percent + "%" }}>
                        <strong>{percent}%</strong>
                    </div>
                    <div>
                        <b>{day.done} / {day.total}</b>
                        <span>Completed</span>
                    </div>
                </div>
                <Link to="/insights" className={styles.week}>
                    <div className={styles.labels}>
                        <b>This week</b>
                        {streakLabel && <span>{streakLabel}</span>}
                    </div>
                    <div className={styles.bars}>
                        {weekOf(date).map((key) => {
                            const point = key === date ? day : tallyOf(week.find((entry) => entry.date === key));
                            const label = weekdayName(weekdayOf(key));
                            const fraction = key <= date && point?.total ? point.done / point.total : null;
                            const title = fraction === null ? label : `${label} · ${point.done} of ${point.total}`;
                            return (
                                <div key={key} title={title} aria-current={key === date ? "date" : undefined}>
                                    <span className="visually-hidden">{title}</span>
                                    <div className={styles.track}>
                                        {fraction !== null && <i style={{ height: `${fraction * 100}%` }} />}
                                    </div>
                                    <span aria-hidden="true">{label[0]}</span>
                                </div>
                            );
                        })}
                    </div>
                </Link>
            </div>
            {message && <p className={styles.note}><b>{message.lead}</b> {message.rest}</p>}
        </section>
    );
};

export default DaySnapshot;
