import { Link, useLocation } from "react-router-dom";
import Brand from "./Brand";
import LevelIndicator from "./LevelIndicator";
import { MAIN, mainFor, HOME_PATH } from "./navigation";
import UserMenu from "./UserMenu";
import Icon from "../ui/Icon";
import IconButton from "../ui/IconButton";
import Kbd from "../ui/Kbd";
import Tooltip from "../ui/Tooltip";
import useAuth from "../../hooks/useAuth";
import useCommands from "../../hooks/useCommands";
import useMediaQuery from "../../hooks/useMediaQuery";
import { reloadApp } from "../../hooks/useStandaloneApp";
import { APP_NAME } from "../../lib/app";
import { cx } from "../../lib/cx";
import { KEYS } from "../../lib/shortcuts";
import styles from "./Sidebar.module.css";

/**
 * The navigation beside every screen on anything wider than a phone: the name, the way into the command
 * menu, the screens, the level and whoever is signed in. On a tablet, or when it has been folded, it
 * narrows to a rail of icons, each named by a tooltip.
 *
 * folded: narrowed by choice. onFold: folds or unfolds it; without one there is no choice to offer.
 */
const Sidebar = ({ folded = false, onFold }) => {
    const isTablet = useMediaQuery("(max-width: 1099.98px)"); // bp: tablet (a phone has the tab bar instead)
    const isRail = isTablet || folded;
    const { levelInfo, levelLoaded } = useAuth();
    const { openMenu, preloadMenu } = useCommands();
    const current = mainFor(useLocation().pathname);

    const fold = onFold && (
        <Tooltip label={folded ? "Unfold sidebar" : "Fold sidebar"} shortcut={KEYS.sidebar} side={isRail ? "right" : "bottom"}>
            <IconButton
                icon="sidebar"
                label={folded ? "Unfold the sidebar" : "Fold the sidebar"}
                aria-expanded={!folded}
                size={isRail ? "lg" : "md"}
                className={styles.fold}
                onClick={onFold}
            />
        </Tooltip>
    );

    return (
        <aside className={cx(styles.side, isRail && styles.rail)}>
            <div className={styles.head}>
                <Link to={HOME_PATH} className={styles.brand} aria-label={`${APP_NAME}: go to Dashboard`}>
                    <Brand markOnly={isRail} />
                </Link>
                {fold}
            </div>

            <Tooltip label="Jump to" shortcut={KEYS.menu} side="right" disabled={!isRail}>
                <button
                    type="button"
                    className={styles.jump}
                    aria-label={isRail ? "Jump to" : undefined}
                    aria-haspopup="dialog"
                    onClick={openMenu}
                    onPointerEnter={preloadMenu}
                    onFocus={preloadMenu}
                >
                    <Icon name="search" size={isRail ? 20 : 16} />
                    {!isRail && (
                        <>
                            <span className={styles.jumpLabel}>Jump to</span>
                            <Kbd keys={KEYS.menu} />
                        </>
                    )}
                </button>
            </Tooltip>

            <nav className={styles.nav} aria-label="Main">
                <ul className={styles.group}>
                    {MAIN.map((destination) => (
                        <li key={destination.id}>
                            <Tooltip label={destination.label} side="right" disabled={!isRail}>
                                <Link
                                    to={destination.path}
                                    aria-current={current === destination ? "page" : undefined}
                                    className={styles.item}
                                    onPointerEnter={destination.preload}
                                    onFocus={destination.preload}
                                >
                                    <Icon name={destination.icon} size={isRail ? 20 : 16} />
                                    <span className={isRail ? "visually-hidden" : undefined}>{destination.label}</span>
                                </Link>
                            </Tooltip>
                        </li>
                    ))}
                    <li>
                        <Tooltip label="Refresh" side="right" disabled={!isRail}>
                            <button type="button" className={styles.item} onClick={reloadApp}>
                                <Icon name="refresh" size={isRail ? 20 : 16} />
                                <span className={isRail ? "visually-hidden" : undefined}>Refresh</span>
                            </button>
                        </Tooltip>
                    </li>
                </ul>
            </nav>

            <LevelIndicator
                compact={isRail}
                loading={!levelLoaded}
                level={levelInfo.level}
                currentXp={levelInfo.currentXp}
                xpForNext={levelInfo.xpForNext}
            />
            <UserMenu compact={isRail} />
        </aside>
    );
};

export default Sidebar;
