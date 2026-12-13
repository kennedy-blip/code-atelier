package com.codeatelier.app

import android.content.Intent
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "SnippetNativeBridge")
class SnippetNativeBridge : Plugin() {

    @PluginMethod
    fun shareSnippetPack(call: PluginCall) {
        val payload = call.getString("payload") ?: ""
        val title = call.getString("title") ?: "CODE-ATELIER Snippet"

        val sendIntent: Intent = Intent().apply {
            action = Intent.ACTION_SEND
            putExtra(Intent.EXTRA_TEXT, "CODE-ATELIER://v1:$payload")
            putExtra(Intent.EXTRA_TITLE, title)
            type = "text/plain"
        }

        val shareIntent = Intent.createChooser(sendIntent, "Share Snippet Pack")
        activity.startActivity(shareIntent)
        call.resolve()
    }
}
