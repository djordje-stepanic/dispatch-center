import type { Brand } from '../brands';
import styles from './app.module.css';
import { Logo } from './logo';

export function App({ brand }: { brand: Brand }) {
  return (
    <>
      <header className={styles.header}>
        <span className={styles.logo}>
          <Logo />
        </span>
        <div>
          <h1 className={styles.title}>{brand.name}</h1>
          <p className={styles.tagline}>{brand.tagline}</p>
        </div>
      </header>
      <main className={styles.main} id="main" />
    </>
  );
}
