// Test script to verify fingerprint generation
import { getBrowserFingerprint, simpleHash } from '@/lib/device/fingerprint';

async function testFingerprint() {
    console.log("Testing browser fingerprint generation...");
    
    try {
        const fp = await getBrowserFingerprint();
        console.log("Fingerprint generated:", fp);
        console.log("Fingerprint length:", fp.length);
        console.log("Fingerprint starts with:", fp.substring(0, 16) + "...");
        
        // Validate format: should be 64 hex characters (SHA-256)
        if (fp.length === 64 && /^[0-9a-f]+$/.test(fp)) {
            console.log("✓ Fingerprint format is valid (64 hex characters)");
        } else {
            console.log("✗ Fingerprint format is invalid - expected 64 hex chars, got", fp.length);
        }
        
        // Test simpleHash fallback
        const simple = simpleHash("test string");
        console.log("Simple hash test:", simple.substring(0, 16) + "...");
        
    } catch (error) {
        console.error("Error generating fingerprint:", error);
    }
}

testFingerprint();