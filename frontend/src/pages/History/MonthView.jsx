import { useNavigate } from "react-router-dom";
import { dayPath, monthPath } from "./historyPaths";
import { HOME_PATH } from "../../components/shell/navigation";
import { Calendar, ErrorState } from "../../components/ui";
import { firstDayOf } from "../../lib/dates";
import { buildMonth } from "../../lib/history";
import { calendarDayWords } from "../../lib/historyWords";
import ProgressDetails from "../Insights/ProgressDetails";
import styles from "./HistoryPage.module.css";

const MonthView = ({ month, today, history, live }) => {
    const navigate = useNavigate();
    const { data, status, retry } = history;
    const { marks, stats } = buildMonth({ month, days: data?.days, today, live });
    if (status === "error") return <ErrorState title="Calendar didn’t load" onRetry={retry} />;

    return (
        <div className={styles.monthView}>
            <div className={styles.monthCard}>
                <Calendar
                    full
                    className={styles.calendar}
                    label="Daily progress"
                    month={month}
                    onMonthChange={(next) => navigate(monthPath(next), { replace: true })}
                    today={today}
                    min={data?.since ?? firstDayOf(month)}
                    max={today}
                    onSelect={(day) => navigate(day === today ? HOME_PATH : dayPath(day))}
                    strongDay={(day) => Boolean(marks.get(day)?.perfect)}
                    describeDay={(day) => calendarDayWords(marks.get(day))}
                    renderDay={(day) => {
                        const mark = marks.get(day);
                        return mark?.total ? (
                            <span className={styles.track}>
                                <span style={{ width: (100 * mark.done / mark.total) + "%" }} />
                            </span>
                        ) : null;
                    }}
                />
                {stats.days > 0 && (
                    <div className={styles.facts}>
                        <span><b>{stats.days}</b> days logged</span>
                        <span><b>{stats.longestRun}</b> best streak</span>
                        <span><b>{stats.lost}</b> XP lost</span>
                    </div>
                )}
            </div>
            <ProgressDetails today={today} live={live} />
        </div>
    );
};

export default MonthView;
