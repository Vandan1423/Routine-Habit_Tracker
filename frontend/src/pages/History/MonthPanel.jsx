import { Navigate, useParams } from "react-router-dom";
import DayView from "./DayView";
import MonthView from "./MonthView";
import { HISTORY_PATH } from "./historyPaths";
import { HOME_PATH } from "../../components/shell/navigation";
import { isDay, isMonth, monthOf } from "../../lib/dates";

// Both the calendar and an individual day's log stay below the Dashboard controls.
const MonthPanel = ({ today, month, history, live }) => {
    const { when } = useParams();
    if (isDay(when)) {
        if (when === today) return <Navigate to={HOME_PATH} replace />;
        if (when > today) return <Navigate to={HISTORY_PATH} replace />;
        return <DayView date={when} today={today} />;
    }
    if (when && (!isMonth(when) || when > monthOf(today))) return <Navigate to={HISTORY_PATH} replace />;
    return <MonthView month={month} today={today} history={history} live={live} />;
};

export default MonthPanel;
