package org.korpix.trustsignal
object SignalPolicy { fun isYellow(signal:String, explicitlyUncertified:Boolean)=signal=="YELLOW" && explicitlyUncertified }