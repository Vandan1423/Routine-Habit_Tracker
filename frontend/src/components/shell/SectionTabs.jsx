import { NavLink } from "react-router-dom";
import Icon from "../ui/Icon";
import styles from "./SectionTabs.module.css";

// The section stays mounted as its individual views load, including bookmarked detail views.
const SectionTabs = ({ section }) => (
    <nav className={styles.frame} aria-label={section.label}>
        <div className={styles.tabs}>
            {section.tabs.map(({ id, label, path, icon, preload }) => (
                <NavLink key={id} to={path} onPointerEnter={preload} onFocus={preload} className={styles.link}>
                    <Icon name={icon} size={17} />
                    {label}
                </NavLink>
            ))}
        </div>
    </nav>
);

export default SectionTabs;
