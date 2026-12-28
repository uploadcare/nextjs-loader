import UploadcareImage from '@uploadcare/nextjs-loader';
import styles from '../../styles/Home.module.css';

const ServerComponentPage = () => (
  <div className={styles.container}>
    <div className={styles.card}>
      <h1>
        <code className={styles.inlineCode}>UploadcareImage</code> in a Server
        Component
      </h1>
      <p>
        The image is served directly from the project&apos;s own subdomain,{' '}
        <code className={styles.inlineCode}>demo.ucarecd.net</code>, without
        proxying through Media Proxy.
      </p>
      <UploadcareImage
        alt="Two people in sunglasses with cold drinks"
        src="https://demo.ucarecd.net/0f3ff097-92f1-48c3-8d48-3970188f0536/"
        width={300}
        height={400}
      />
    </div>
  </div>
);

export default ServerComponentPage;
