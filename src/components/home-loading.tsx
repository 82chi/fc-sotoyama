import styles from "./home-loading.module.css";

export function HomeLoading({ label, compact = false }: { label: string; compact?: boolean }) {
  return <div className={`${styles.loading} ${compact ? styles.compact : ""}`} role="status" aria-live="polite" aria-busy="true">
    {!compact && <div aria-hidden="true" className={styles.skeletons}>
      {[0, 1, 2].map(index => <div key={index} className={`card event ${styles.skeleton}`}>
        <div className={styles.heading}><span className={styles.date}/><span className={styles.time}/></div>
        <span className={styles.venue}/>
        <div className={styles.counts}><span/><span/></div>
        <span className={styles.action}/>
      </div>)}
    </div>}
    <div className={styles.status}>
      <span className={styles.ball} aria-hidden="true">⚽</span>
      <span>{label}</span>
    </div>
  </div>;
}
