package com.disaster.service;

import com.disaster.config.AIProperties;
import com.disaster.dto.ai.GeminiSeverityAssessment;
import com.disaster.dto.ai.GeminiSeverityRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.http.HttpMethod.POST;
import static org.hamcrest.Matchers.containsString;

class GeminiSeverityAssessmentServiceTest {

    @Test
    void sendsServerKeyAndParsesGeminiAdvisory() {
        AIProperties properties = new AIProperties();
        properties.getGemini().setApiKey("test-server-key");
        properties.setGeminiApiBaseUrl("https://gemini.test/v1beta");
        RestTemplate restTemplate = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("https://gemini.test/v1beta/models/gemini-3.5-flash:generateContent"))
                .andExpect(method(POST))
                .andExpect(header("x-goog-api-key", "test-server-key"))
                .andExpect(content().string(containsString("Rising flood water")))
                .andRespond(withSuccess(
                        "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":"
                                + "\"{\\\"severity\\\":\\\"HIGH\\\",\\\"summary\\\":\\\"Rising flood water threatens low areas.\\\","
                                + "\\\"secondaryRisks\\\":[\\\"Power hazards\\\"],"
                                + "\\\"evacuationGuidance\\\":[\\\"Use official routes and avoid floodwater.\\\"],"
                                + "\\\"casualtyEstimateLow\\\":null,\\\"casualtyEstimateHigh\\\":null}\"}]}}]}",
                        MediaType.APPLICATION_JSON));

        GeminiSeverityRequest request = new GeminiSeverityRequest();
        request.setDisasterType("Flood");
        request.setSeverity("HIGH");
        request.setDescription("Rising flood water near homes");

        GeminiSeverityAssessment result = new GeminiSeverityAssessmentService(properties, restTemplate,
                new ObjectMapper()).assess(request);

        server.verify();
        assertEquals("HIGH", result.getSeverity());
        assertEquals("Rising flood water threatens low areas.", result.getSummary());
        assertEquals(1, result.getSecondaryRisks().size());
        assertNotNull(result.getGeneratedAt());
    }
}