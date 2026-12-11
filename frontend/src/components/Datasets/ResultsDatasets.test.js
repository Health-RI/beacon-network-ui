import { render, screen } from '@testing-library/react';
import axios from 'axios';
import ResultsDatasets from './ResultsDatasets';

jest.mock('axios', () => ({ get: jest.fn() }));

// The description comes from the aggregated /info response, i.e. it is written by the
// operators of the federated beacons. It must be treated as untrusted.
function mockInfoWithDescription(description) {
    axios.get.mockResolvedValue({
        data: {
            responses: [
                {
                    meta: { beaconId: 'org.example.beacon' },
                    response: {
                        name: 'Example beacon',
                        description: description,
                        alternativeUrl: 'https://beacon.example.org/api',
                        organization: {
                            name: 'Example organization',
                            logoUrl: 'https://beacon.example.org/logo.png',
                            welcomeUrl: 'https://example.org',
                            contactUrl: 'mailto:info@example.org',
                        },
                    },
                },
            ],
        },
    });
}

afterEach(() => {
    delete window.injected;
});

test('a description with a link still shows a working link', async () => {
    mockInfoWithDescription('More info on <a href="https://example.org/about">our website</a>.');

    render(<ResultsDatasets />);

    const link = await screen.findByRole('link', { name: 'our website' });
    expect(link).toHaveAttribute('href', 'https://example.org/about');
});

test('a description cannot inject a script into the members page', async () => {
    // Contains '<a href' to pass the check in the component, plus an image whose onerror runs a script.
    mockInfoWithDescription(
        '<a href="https://example.org">link</a><img src="x" onerror="window.injected = true">'
    );

    const { container } = render(<ResultsDatasets />);
    await screen.findByText('Example beacon');

    expect(container.querySelector('img[onerror]')).toBeNull();
    expect(container.querySelector('[onerror], [onload], script')).toBeNull();
    expect(window.injected).toBeUndefined();
});

test('a description cannot contain a javascript: link', async () => {
    mockInfoWithDescription('<a href="javascript:window.injected = true">click me</a>');

    const { container } = render(<ResultsDatasets />);
    await screen.findByText('Example beacon');

    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
});
