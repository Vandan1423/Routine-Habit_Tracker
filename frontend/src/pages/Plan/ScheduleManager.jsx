import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import PlanItemMenu from "./PlanItemMenu";
import PlanRow from "./PlanRow";
import useReorder from "./useReorder";
import { ItemEditor, PauseDialog } from "../../components/plan";
import { EmptyState, ErrorState, SectionHeader, Skeleton } from "../../components/ui";
import usePlan from "../../hooks/usePlan";
import useToday from "../../hooks/useToday";
import { cx } from "../../lib/cx";
import { movedWords } from "../../lib/itemWords";
import { buildPlan, moveWithin } from "../../lib/plan";
import { firstDayOfWeek } from "../../lib/week";
import styles from "./PlanPage.module.css";

/**
 * One part of the day in the plan: a heading over its rows. Its routines stand in the order of the clock;
 * its habits follow in an order that can be changed, by dragging or from the keyboard.
 *
 * block: from buildPlan
 * reorderable: its habits may be put in another order (not while one day of this week is picked out)
 * onReorder(ids, { id, to }): its habits' ids in their new order
 * the rest is passed to each row and its menu
 */
const PlanBlock = ({
    block,
    reorderable,
    today,
    firstDay,
    onReorder,
    onEdit,
    onDelete,
    onPause,
    onResume,
    onRetire,
    onShowUnder,
}) => {
    // One still on its way to the server has no id to be put in order by yet
    const habitIds = block.items.filter((item) => item.kind === "habit" && !item.saving).map((item) => item.id);
    const canReorder = reorderable && habitIds.length > 1;
    const { handleProps, rowStyle, dragging, settling } = useReorder({ ids: habitIds, onReorder });

    const move = (item, direction) => {
        const from = habitIds.indexOf(item.id);
        onReorder(moveWithin(habitIds, from, from + direction), { id: item.id, to: from + direction });
    };

    return (
        <section className={styles.block} aria-label={block.label}>
            <SectionHeader
                className={styles.head}
                title={block.label}
                meta={String(block.items.length)}
            />
            <ul
                className={cx(styles.rows, (dragging || settling) && styles.held, settling && styles.settling)}
                data-reorder-list=""
            >
                <AnimatePresence initial={false}>
                    {block.items.map((item) => {
                        const place = habitIds.indexOf(item.id);
                        const sortable = canReorder && item.kind === "habit" && !item.saving;

                        return (
                            <PlanRow
                                key={item.row}
                                item={item}
                                today={today}
                                firstDay={firstDay}
                                handle={sortable ? handleProps(item.id) : null}
                                dragging={dragging === item.id}
                                style={sortable ? rowStyle(item.id) : undefined}
                                menu={
                                    item.saving ? null : <PlanItemMenu
                                        item={item}
                                        onEdit={onEdit}
                                        onDelete={onDelete}
                                        onPause={onPause}
                                        onResume={onResume}
                                        onRetire={onRetire}
                                        onShowUnder={onShowUnder}
                                        onMove={sortable ? move : null}
                                        canMoveUp={place > 0}
                                        canMoveDown={place < habitIds.length - 1}
                                    />
                                }
                            />
                        );
                    })}
                </AnimatePresence>
            </ul>
        </section>
    );
};

// Includes paused and off-day items as well as future one-off tasks.
const ScheduleManager = () => {
    const { ensure, retry, routines, status, reorderHabits, deleteItem, retireItem, resumeItem } = usePlan();
    const today = useToday();
    const { habits, date } = today;
    const [firstDay] = useState(firstDayOfWeek);
    const [editing, setEditing] = useState(null);
    const [pausing, setPausing] = useState(null);
    const [said, setSaid] = useState("");

    useEffect(() => { ensure(); }, [ensure]);
    const shown = useMemo(
        () => buildPlan({ routines, habits, today: date, firstDay }),
        [routines, habits, date, firstDay],
    );

    if (status === "error") return <ErrorState title="Couldn’t load your schedule" onRetry={retry} />;
    if (status !== "ready") return <Skeleton variant="text" width="60%" />;
    if (shown.empty) return <EmptyState title="No scheduled items yet" size="sm" />;

    const edit = (item) => setEditing({ kind: item.kind, item: item.source });
    const remove = (item) => deleteItem(item.kind, item.source);
    const pause = (item) => setPausing({ kind: item.kind, item: item.source });
    const resume = (item) => resumeItem(item.kind, item.source);
    const retire = (item) => retireItem(item.kind, item.source);
    const showUnder = (item, block) => today.moveHabit(item.id, block);

    const reorder = (ids, { id, to }) => {
        reorderHabits(ids);
        setSaid(movedWords(habits.find((habit) => habit._id === id)?.title ?? "", to + 1, ids.length));
    };

    const rowProps = {
        today: date,
        firstDay,
        onEdit: edit,
        onDelete: remove,
        onPause: pause,
        onResume: resume,
        onRetire: retire,
        onShowUnder: showUnder,
    };

    return (
        <>
            {shown.blocks.map((block) => (
                <PlanBlock
                    key={block.id}
                    block={block}
                    reorderable
                    onReorder={reorder}
                    {...rowProps}
                />
            ))}

            {shown.upcoming.length > 0 && (
                <section className={styles.block} aria-label="One-off tasks">
                    <SectionHeader
                        className={styles.head}
                        title="One-off tasks"
                        meta={String(shown.upcoming.length)}
                    />
                    <ul className={styles.rows}>
                        <AnimatePresence initial={false}>
                            {shown.upcoming.map((item) => (
                                <PlanRow
                                    key={item.row}
                                    item={item}
                                    today={date}
                                    firstDay={firstDay}
                                    menu={item.saving ? null : <PlanItemMenu item={item} onEdit={edit} onDelete={remove} />}
                                />
                            ))}
                        </AnimatePresence>
                    </ul>
                </section>
            )}
            <p className="visually-hidden" aria-live="polite">{said}</p>
            <ItemEditor request={editing} onClose={() => setEditing(null)} />
            <PauseDialog request={pausing} onClose={() => setPausing(null)} />
        </>
    );
};

export default ScheduleManager;
