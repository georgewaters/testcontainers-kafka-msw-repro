/**
 * Minimal reproduction of EPIPE errors when using MSW with testcontainers.
 *
 * This demonstrates that when MSW's interceptor is applied without any request
 * handlers, high-concurrency requests to Docker's Unix socket cause intermittent
 * EPIPE errors.
 *
 * Run with: node repro.mjs
 *
 * Expected behavior: KafkaContainer should start successfully
 * Actual behavior: Intermittent EPIPE errors during container startup
 */

import { KafkaContainer } from '@testcontainers/kafka';
import { setupServer } from 'msw/node';

const server = setupServer();
server.listen({ onUnhandledRequest: 'bypass' });

try {
  console.log('Starting Kafka container...');
  const kafka = await new KafkaContainer('confluentinc/cp-kafka:7.5.0')
    .withExposedPorts(9093)
    .start();

  console.log(`✓ Kafka container started successfully`);
  console.log(`Broker: ${kafka.getHost()}:${kafka.getMappedPort(9093)}`);

  await kafka.stop();
  console.log('✓ Kafka container stopped');

} catch (error) {
  console.error('✗ Failed to start Kafka container:');
  console.error(error.message);

  process.exitCode = 1;
} finally {
  server.close();
  console.log('\nMSW server closed');
}
