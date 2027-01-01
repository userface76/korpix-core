package org.korpix.trustsignal
import org.junit.Test
import org.junit.Assert.*
class SignalPolicyTest {
 @Test fun advisoryOnly(){assertTrue(SignalPolicy.isYellow("YELLOW",true));for(s in listOf("GRAY","GREEN","RED",""))assertFalse(SignalPolicy.isYellow(s,true));assertFalse(SignalPolicy.isYellow("YELLOW",false))}
}