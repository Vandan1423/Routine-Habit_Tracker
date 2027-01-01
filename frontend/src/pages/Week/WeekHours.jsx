import { useState } from "react";
import { MiniStrip } from "../../components/day";
import { WeekGrid } from "../../components/week";
import usePlan from "../../hooks/usePlan";
import { retimedWords } from "../../lib/itemWords";
import { toast } from "../../lib/toast";
import useMediaQuery from "../../hooks/useMediaQuery";
import { cx } from "../../lib/cx";
import { formatDayPlain } from "../../lib/dates";
import { isDraftId } from "../../lib/drafts";
import { weekdayName } from "../../lib/week";
import { dayStandingWords } from "../../lib/weekWords";
import { itemPath } from "../Plan/planPaths";
import styles from "./WeekPage.module.css";

// How a routine stood on a day, for its block: by what was recorded, by what Today shows, or not yet
const routineTone = (item, day, { marks, live }) => {
    if (day.when === "ahead") return "plain";
    if (day.when === "today") {
        const now = live.get(item.key);
        if (!now) return "plain";
        if (now.done) return now.late ? "late" : "done";
        return now.overdue ? "open" : "plain";
    }
    return marks.get(`${day.date}|${item.kind}|${item.id}`)?.status ?? "plain";
};

/**
 * The week hour by hour: the routines the plan asks of each day at their times, and the to-dos planned
 * at a time, which can be carried to another time or another day. A to-do with no time sits in the band
 * over the hours. Pressing an empty hour writes a new to-do there. On a phone, one day at a time.
 *
 * week: from buildWeek. marks, live: as on Plan's calendar. now: the moment it is
 * onCreate(date, time), onOpen(todo), onPlan(todo, { date, time, endTime })
 */
const WeekHours = ({ week, marks, live, now, onCreate, onOpen, onPlan }) => {
    const { updateItem } = usePlan();
    const move = (event, next) => {
        if (event.todo) {
            onPlan(event.todo, { date: next.date, time: next.start, endTime: next.end });
            return;
        }
        // Time changes on a recurring routine apply to every occurrence. The days stay fixed.
        const { item } = event;
        if (event.date !== next.date) {
            toast("Use Manage to change the days of a routine.");
            return;
        }
        const was = { startTime: item.source.startTime, endTime: item.source.endTime ?? "" };
        updateItem("routine", item.id, { startTime: next.start, endTime: next.end ?? "" }).then(
            () => toast(retimedWords(item.title, next.start, Boolean(item.once)), {
                id: `retimed-${item.id}`,
                action: { label: "Undo", onClick: () => updateItem("routine", item.id, was)
                    .catch(() => toast.error("Couldn’t restore the previous time.")) },
            }),
            () => toast.error(`“${item.title}” didn’t move. Check your connection and try again.`),
        );
    };
    const isPhone = useMediaQuery("(max-width: 699.98px)"); // bp: phone
    const todayIndex = Math.max(week.days.findIndex((day) => day.when === "today"), 0);
    const [picked, setPicked] = useState(null);
    const shownDays = isPhone ? [week.days[picked ?? todayIndex]] : week.days;

    const days = shownDays.map((day) => ({
        date: day.date,
        today: day.when === "today",
        past: day.when === "past",
        // Nothing new is planned for a day that has gone by
        closed: day.when === "past",
        head: (
            <>
                <span className={styles.gridDay}>
                    <span>{weekdayName(day.day, "short")}</span>
                    <b className={cx(day.when === "today" && styles.nowNumber)}>{Number(day.date.slice(8))}</b>
                </span>
                <MiniStrip total={day.standing.total} done={day.standing.done} settled={day.when === "past"} />
                <span className="visually-hidden">
                    {formatDayPlain(day.date)}: {dayStandingWords(day)}
                </span>
            </>
        ),
    }));

    const events = shownDays.flatMap((day) => [
        ...day.items
            .filter((item) => item.kind === "routine" && item.start)
            .map((item) => ({
                key: `${day.date}|${item.key}`,
                date: day.date,
                start: item.start,
                end: item.end,
                title: item.title,
                kind: "routine",
                tone: routineTone(item, day, { marks, live }),
                to: itemPath(item),
                movable: day.when !== "past" && !item.saving,
                item,
            })),
        ...day.todos
            .filter((todo) => todo.time)
            .map((todo) => ({
                key: `todo:${todo._id}`,
                date: day.date,
                start: todo.time,
                end: todo.endTime,
                title: todo.title,
                kind: "todo",
                tone: todo.done ? "done" : day.when === "past" ? "open" : "plain",
                onPress: () => onOpen(todo),
                label: `To-do: ${todo.title}${todo.done ? ", done" : ""}`,
                movable: !isDraftId(todo._id),
                todo,
            })),
    ]);

    const bands = Object.fromEntries(
        shownDays.map((day) => [
            day.date,
            day.todos
                .filter((todo) => !todo.time)
                .map((todo) => (
                    <button
                        key={todo._id}
                        type="button"
                        className={cx(styles.bandTodo, todo.done && styles.bandDone)}
                        onClick={() => onOpen(todo)}
                    >
                        <span className={styles.bandBox} aria-hidden="true" />
                        <span className={styles.bandTitle}>{todo.title}</span>
                    </button>
                )),
        ]),
    );

    return (
        <div className={styles.hours}>
            {isPhone && (
                <div className={styles.picker} role="group" aria-label="Day to show">
                    {week.days.map((day, index) => (
                        <button
                            key={day.date}
                            type="button"
                            className={cx(styles.pick, day.when === "today" && styles.pickToday)}
                            aria-pressed={index === (picked ?? todayIndex)}
                            onClick={() => setPicked(index)}
                        >
                            <span>{weekdayName(day.day, "short")}</span>
                            <span className={styles.pickCount}>{Number(day.date.slice(8))}</span>
                        </button>
                    ))}
                </div>
            )}
            <WeekGrid
                days={days}
                events={events}
                bands={bands}
                now={now}
                across
                label="The week, hour by hour"
                onCreate={onCreate}
                onMove={move}
            />
            <p className={styles.gridHint}>
                Drag a routine to change its time on every scheduled day. Tap an empty hour to add a to-do.
            </p>
        </div>
    );
};

export default WeekHours;
